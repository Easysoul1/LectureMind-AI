import struct
import subprocess
import zlib
from pathlib import Path

import pytest

from app.audio.processor import AudioProcessor
from app.core.config import Settings
from app.core.errors import AudioProcessingError


def _generate_wav(target: Path, duration_seconds: float = 25.0) -> None:
    subprocess.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-y",
            "-f",
            "lavfi",
            "-i",
            f"sine=frequency=440:duration={duration_seconds}",
            "-ar",
            "44100",
            "-ac",
            "2",
            str(target),
        ],
        check=True,
        capture_output=True,
    )


def _write_tiny_png(path: Path, width: int = 16, height: int = 16) -> None:
    raw_rows = b"".join(b"\x00" + (b"\x20\x40\x80" * width) for _ in range(height))
    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack("!I", len(data)) + tag + data + struct.pack("!I", zlib.crc32(tag + data) & 0xFFFFFFFF)
    ihdr = struct.pack("!IIBBBBB", width, height, 8, 2, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw_rows)) + chunk(b"IEND", b"")
    path.write_bytes(png)


def _generate_mp4_video(target: Path, duration_seconds: float = 6.0) -> None:
    frame_png = target.parent / "_frame.png"
    _write_tiny_png(frame_png)
    subprocess.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-y",
            "-loop",
            "1",
            "-framerate",
            "5",
            "-i",
            str(frame_png),
            "-f",
            "lavfi",
            "-i",
            f"sine=frequency=520:duration={duration_seconds}",
            "-t",
            str(duration_seconds),
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            str(target),
        ],
        check=True,
        capture_output=True,
    )


@pytest.mark.integration
def test_audio_validation_rejects_missing_and_unsupported_files(tmp_path: Path) -> None:
    processor = AudioProcessor(Settings(ASR_PROVIDER="mock", LLM_PROVIDER="mock", EMBEDDING_PROVIDER="mock"))

    with pytest.raises(AudioProcessingError) as missing_exc:
        processor.validate_file(str(tmp_path / "does_not_exist.mp3"))
    assert missing_exc.value.code == "MEDIA_FILE_NOT_FOUND"

    bad_ext = tmp_path / "notes.pdf"
    bad_ext.write_bytes(b"not audio")
    with pytest.raises(AudioProcessingError) as ext_exc:
        processor.validate_file(str(bad_ext))
    assert ext_exc.value.code == "UNSUPPORTED_MEDIA_FORMAT"

    empty_file = tmp_path / "empty.mp3"
    empty_file.write_bytes(b"")
    with pytest.raises(AudioProcessingError) as empty_exc:
        processor.validate_file(str(empty_file))
    assert empty_exc.value.code == "EMPTY_MEDIA_FILE"


@pytest.mark.integration
def test_audio_preprocessing_and_overlapping_chunk_timestamps(tmp_path: Path) -> None:
    wav_file = tmp_path / "lecture_sample.wav"
    _generate_wav(wav_file, duration_seconds=25.0)
    original_size = wav_file.stat().st_size

    processor = AudioProcessor(Settings(ASR_PROVIDER="mock", LLM_PROVIDER="mock", EMBEDDING_PROVIDER="mock"))
    result = processor.prepare_audio(
        lecture_id="lec-audio-test",
        input_file_path=str(wav_file),
        output_dir=str(tmp_path / "out"),
        chunk_duration_seconds=12,
        chunk_overlap_seconds=2,
        normalize_volume=True,
    )

    assert result.was_video is False
    assert result.sample_rate == 16000
    assert result.channels == 1
    assert 24.5 <= result.duration_seconds <= 25.5
    # Original media preserved untouched
    assert wav_file.exists() and wav_file.stat().st_size == original_size
    assert Path(result.processed_audio_path).exists()

    # 25s audio with 12s chunks and 2s overlap -> step=10s -> chunks at [0..12], [10..22], [20..25]
    assert len(result.chunks) == 3
    assert result.chunks[0].start_offset_seconds == 0.0
    assert result.chunks[0].end_offset_seconds == 12.0
    assert result.chunks[1].start_offset_seconds == 10.0
    assert result.chunks[1].end_offset_seconds == 22.0
    assert result.chunks[2].start_offset_seconds == 20.0
    assert all(Path(c.file_path).exists() and c.size_bytes > 0 for c in result.chunks)


@pytest.mark.integration
def test_video_audio_extraction_preserves_original_video(tmp_path: Path) -> None:
    mp4_file = tmp_path / "lecture_video.mp4"
    _generate_mp4_video(mp4_file, duration_seconds=6.0)

    processor = AudioProcessor(Settings(ASR_PROVIDER="mock", LLM_PROVIDER="mock", EMBEDDING_PROVIDER="mock"))
    result = processor.prepare_audio(
        lecture_id="lec-video-test",
        input_file_path=str(mp4_file),
        output_dir=str(tmp_path / "video_out"),
        chunk_duration_seconds=60,
        chunk_overlap_seconds=5,
    )

    assert result.was_video is True
    assert Path(result.processed_audio_path).exists()
    assert mp4_file.exists()
    assert len(result.chunks) == 1
    assert result.chunks[0].start_offset_seconds == 0.0
