from pathlib import Path

from PIL import Image


PROJECT_ROOT = Path(__file__).resolve().parents[1]
PUBLIC_DIR = PROJECT_ROOT / "public"
MAX_SIZE = (720, 405)


def main() -> None:
    generated = 0

    for group in ("members", "parents"):
        source_dir = PUBLIC_DIR / group
        output_dir = PUBLIC_DIR / "thumbs" / group
        output_dir.mkdir(parents=True, exist_ok=True)

        for source in sorted(source_dir.iterdir()):
            if source.suffix.lower() not in {".jpg", ".jpeg", ".png"}:
                continue

            output = output_dir / f"{source.stem}.webp"
            with Image.open(source) as image:
                thumbnail = image.convert("RGB")
                thumbnail.thumbnail(MAX_SIZE, Image.Resampling.LANCZOS)
                thumbnail.save(output, "WEBP", quality=72, method=6)
            generated += 1

    print(f"Generated {generated} WebP thumbnails.")


if __name__ == "__main__":
    main()
