import json
import math
import re
import subprocess
from dataclasses import dataclass
from pathlib import Path
from typing import Optional

from app.core.config import Settings
from app.core.errors import AudioProcessingError
from app.schemas.contracts import AudioChunkInfo, AudioPrepareResponse, NoisySection

SUPPORTED_AUDIO_EXTENSIONS = {".mp3", ".wav", ".m4a", ".ogg", ".flac", ".mpeg", ".mpga", ".webm", ".aac"}
SUPPORTED_VIDEO_EXTENSIONS = {".mp4", ".mkv", ".mov", ".avi", ".webm"}
SUPPORTED_MEDIA_EXTENSIONS = SUPPORTED_AUDIO_EXTENSIONS | SUPPORTED_VIDEO_EXTENSIONS


@dataclass
class MediaProbe:
    duration_seconds: float
    has_audio: bool
    has_video: bool
    sample_rate: int
    channels: int
    size_bytes: int


class AudioProcessor:
    """FFmpeg-backed media validator, audio extractor, normalizer, and chunker."""

    def __init__(self, settings: Settings):
        self.settings = settings

    def validate_file(self, file_path: str) -> Path:
        path = Path(file_path)
        if not path.exists() or not path.is_file():
            raise AudioProcessingError(
                f"Media file not found at path: {file_path}",
                code="MEDIA_FILE_NOT_FOUND",
                status_code=404,
            )

        ext = path.suffix.lower()
        if ext not in SUPPORTED_MEDIA_EXTENSIONS:
            raise AudioProcessingError(
                f"Unsupported media format '{ext}'. Supported formats: {sorted(SUPPORTED_MEDIA_EXTENSIONS)}",
                code="UNSUPPORTED_MEDIA_FORMAT",
                status_code=400,
            )

        size_bytes = path.stat().st_size
        if size_bytes == 0:
            raise AudioProcessingError(
                "Uploaded media file is empty.",
                code="EMPTY_MEDIA_FILE",
                status_code=400,
            )

        max_bytes = self.settings.max_upload_size_mb * 1024 * 1024
        if size_bytes > max_bytes:
            raise AudioProcessingError(
                f"File size ({size_bytes} bytes) exceeds maximum limit of {self.settings.max_upload_size_mb} MB.",
                code="FILE_TOO_LARGE",
                status_code=413,
            )
        return path

    def probe_media(self, file_path: Path) -> MediaProbe:
        cmd = [
            "ffprobe",
            "-v",
            "quiet",
            "-print_format",
            "json",
            "-show_format",
            "-show_streams",
            str(file_path),
        ]
        try:
            proc = subprocess.run(cmd, capture_output=True, text=True, check=True, timeout=30)
        except FileNotFoundError as exc:
            raise AudioProcessingError("ffprobe is not installed or not in PATH.", code="FFMPEG_MISSING", status_code=500) from exc
        except subprocess.CalledProcessError as exc:
            raise AudioProcessingError(
                f"Invalid or corrupted media file: {exc.stderr.strip() or 'ffprobe failed'}",
                code="CORRUPT_MEDIA_FILE",
                status_code=422,
            ) from exc

        data = json.loads(proc.stdout or "{}")
        streams = data.get("streams", [])
        fmt = data.get("format", {})

        audio_streams = [s for s in streams if s.get("codec_type") == "audio"]
        video_streams = [s for s in streams if s.get("codec_type") == "video"]

        if not audio_streams:
            raise AudioProcessingError(
                "Media file does not contain an audio stream.",
                code="NO_AUDIO_STREAM",
                status_code=422,
            )

        raw_duration = fmt.get("duration") or audio_streams[0].get("duration")
        try:
            duration = float(raw_duration)
        except (TypeError, ValueError) as exc:
            raise AudioProcessingError("Unable to determine media duration.", code="INVALID_DURATION") from exc

        if duration <= 0:
            raise AudioProcessingError("Media duration must be greater than zero.", code="INVALID_DURATION")

        if duration > self.settings.max_lecture_duration_seconds:
            raise AudioProcessingError(
                f"Lecture duration ({duration:.1f}s) exceeds limit ({self.settings.max_lecture_duration_seconds}s).",
                code="LECTURE_TOO_LONG",
                status_code=422,
            )

        sample_rate = int(audio_streams[0].get("sample_rate") or 16000)
        channels = int(audio_streams[0].get("channels") or 1)
        return MediaProbe(
            duration_seconds=round(duration, 3),
            has_audio=True,
            has_video=len(video_streams) > 0,
            sample_rate=sample_rate,
            channels=channels,
            size_bytes=file_path.stat().st_size,
        )

    def _run_ffmpeg(self, args: list[str], timeout: int = 300) -> subprocess.CompletedProcess[str]:
        cmd = ["ffmpeg", "-hide_banner", "-y", *args]
        try:
            return subprocess.run(cmd, capture_output=True, text=True, check=True, timeout=timeout)
        except FileNotFoundError as exc:
            raise AudioProcessingError("ffmpeg is not installed or not in PATH.", code="FFMPEG_MISSING", status_code=500) from exc
        except subprocess.CalledProcessError as exc:
            raise AudioProcessingError(
                f"FFmpeg processing failed: {exc.stderr[-400:].strip()}",
                code="FFMPEG_FAILED",
                status_code=500,
            ) from exc

    def _available_filters(self) -> set[str]:
        if hasattr(self, "_filter_cache"):
            return self._filter_cache  # type: ignore[return-value]
        try:
            proc = subprocess.run(
                ["ffmpeg", "-hide_banner", "-filters"],
                capture_output=True,
                text=True,
                check=True,
                timeout=15,
            )
            found = set(re.findall(r"^\s*[T\.S\.C\.]+\s+([a-zA-Z0-9_]+)\s+", proc.stdout, flags=re.MULTILINE))
        except Exception:
            found = set()
        self._filter_cache = found
        return found

    def analyze_noise_and_volume(self, audio_path: Path) -> tuple[Optional[float], Optional[float], list[NoisySection]]:
        """Inspect loudness and detect potential clipping or extended silence/noise sections."""
        available = self._available_filters()
        filters = []
        if "volumedetect" in available:
            filters.append("volumedetect")
        if "silencedetect" in available:
            filters.append("silencedetect=noise=-45dB:d=4")

        stderr = ""
        if filters:
            proc = self._run_ffmpeg(
                [
                    "-i",
                    str(audio_path),
                    "-af",
                    ",".join(filters),
                    "-f",
                    "null",
                    "-",
                ],
                timeout=120,
            )
            stderr = proc.stderr or ""

        mean_match = re.search(r"mean_volume:\s*(-?\d+(?:\.\d+)?)\s*dB", stderr)
        max_match = re.search(r"max_volume:\s*(-?\d+(?:\.\d+)?)\s*dB", stderr)

        mean_db = float(mean_match.group(1)) if mean_match else None
        max_db = float(max_match.group(1)) if max_match else None

        noisy_sections: list[NoisySection] = []
        if mean_db is not None and mean_db < -38.0:
            noisy_sections.append(
                NoisySection(
                    start_seconds=0.0,
                    end_seconds=0.0,
                    reason=f"Very low average speech volume detected ({mean_db:.1f} dB).",
                )
            )
        if max_db is not None and max_db >= -0.3:
            noisy_sections.append(
                NoisySection(
                    start_seconds=0.0,
                    end_seconds=0.0,
                    reason=f"Potential audio clipping / distortion detected (peak {max_db:.1f} dB).",
                )
            )

        silence_starts = [float(m.group(1)) for m in re.finditer(r"silence_start:\s*(\d+(?:\.\d+)?)", stderr)]
        silence_ends = [float(m.group(1)) for m in re.finditer(r"silence_end:\s*(\d+(?:\.\d+)?)", stderr)]
        for start, end in zip(silence_starts, silence_ends):
            if end - start >= 6.0:
                noisy_sections.append(
                    NoisySection(
                        start_seconds=round(start, 2),
                        end_seconds=round(end, 2),
                        reason="Extended silence or dead-air segment detected.",
                    )
                )

        return mean_db, max_db, noisy_sections

    def prepare_audio(
        self,
        lecture_id: str,
        input_file_path: str,
        output_dir: str,
        chunk_duration_seconds: Optional[int] = None,
        chunk_overlap_seconds: Optional[int] = None,
        normalize_volume: bool = True,
    ) -> AudioPrepareResponse:
        source_path = self.validate_file(input_file_path)
        probe = self.probe_media(source_path)

        out_root = Path(output_dir)
        chunks_dir = out_root / "chunks"
        chunks_dir.mkdir(parents=True, exist_ok=True)

        # Preserve original media; write normalized 16kHz mono MP3 (compact for Groq 25MB limit)
        processed_path = out_root / f"{lecture_id}_processed.mp3"
        available = self._available_filters()
        af_filters: list[str] = []
        if "highpass" in available:
            af_filters.append("highpass=f=80")
        if "lowpass" in available:
            af_filters.append("lowpass=f=7800")
        if normalize_volume and "loudnorm" in available:
            af_filters.append("loudnorm=I=-16:TP=-1.5:LRA=11")

        ffmpeg_args = [
            "-i",
            str(source_path),
            "-vn",
            "-ac",
            "1",
            "-ar",
            "16000",
        ]
        if af_filters:
            ffmpeg_args.extend(["-af", ",".join(af_filters)])
        ffmpeg_args.extend(["-c:a", "libmp3lame", "-b:a", "64k", str(processed_path)])
        self._run_ffmpeg(ffmpeg_args)

        processed_probe = self.probe_media(processed_path)
        mean_db, max_db, noisy_sections = self.analyze_noise_and_volume(processed_path)

        chunk_len = chunk_duration_seconds or self.settings.audio_chunk_duration_seconds
        overlap = (
            chunk_overlap_seconds
            if chunk_overlap_seconds is not None
            else self.settings.audio_chunk_overlap_seconds
        )
        if overlap >= chunk_len:
            overlap = max(0, chunk_len // 4)

        chunks: list[AudioChunkInfo] = []
        total_duration = processed_probe.duration_seconds

        if total_duration <= chunk_len:
            chunk_file = chunks_dir / "chunk_0000.mp3"
            self._run_ffmpeg(["-i", str(processed_path), "-c", "copy", str(chunk_file)])
            chunks.append(
                AudioChunkInfo(
                    chunk_index=0,
                    file_path=str(chunk_file.resolve()),
                    start_offset_seconds=0.0,
                    end_offset_seconds=round(total_duration, 3),
                    duration_seconds=round(total_duration, 3),
                    size_bytes=chunk_file.stat().st_size,
                )
            )
        else:
            step = chunk_len - overlap
            num_chunks = math.ceil(max(0.001, total_duration - overlap) / step)
            for idx in range(num_chunks):
                start_sec = round(idx * step, 3)
                if start_sec >= total_duration:
                    break
                end_sec = round(min(total_duration, start_sec + chunk_len), 3)
                dur_sec = round(end_sec - start_sec, 3)
                if dur_sec < 0.25:
                    break

                chunk_file = chunks_dir / f"chunk_{idx:04d}.mp3"
                self._run_ffmpeg(
                    [
                        "-ss",
                        f"{start_sec:.3f}",
                        "-t",
                        f"{dur_sec:.3f}",
                        "-i",
                        str(processed_path),
                        "-ac",
                        "1",
                        "-ar",
                        "16000",
                        "-c:a",
                        "libmp3lame",
                        "-b:a",
                        "64k",
                        str(chunk_file),
                    ]
                )
                size_bytes = chunk_file.stat().st_size
                if size_bytes > self.settings.asr_max_chunk_bytes:
                    raise AudioProcessingError(
                        f"Chunk {idx} size ({size_bytes} bytes) exceeds ASR limit ({self.settings.asr_max_chunk_bytes} bytes).",
                        code="CHUNK_EXCEEDS_PROVIDER_LIMIT",
                        status_code=422,
                    )
                chunks.append(
                    AudioChunkInfo(
                        chunk_index=idx,
                        file_path=str(chunk_file.resolve()),
                        start_offset_seconds=start_sec,
                        end_offset_seconds=end_sec,
                        duration_seconds=dur_sec,
                        size_bytes=size_bytes,
                    )
                )

        return AudioPrepareResponse(
            lecture_id=lecture_id,
            original_file_path=str(source_path.resolve()),
            processed_audio_path=str(processed_path.resolve()),
            was_video=probe.has_video,
            duration_seconds=total_duration,
            sample_rate=16000,
            channels=1,
            mean_volume_db=mean_db,
            max_volume_db=max_db,
            noisy_sections=noisy_sections,
            chunks=chunks,
        )
