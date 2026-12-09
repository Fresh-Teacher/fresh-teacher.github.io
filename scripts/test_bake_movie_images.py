import io
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from PIL import Image
import bake_movie_images as baker


class MovieImageBakingTest(unittest.TestCase):
    def test_backdrop_is_webp_at_most_1280_pixels_without_metadata(self):
        buffer = io.BytesIO()
        Image.new("RGB", (2560, 1440), "green").save(buffer, "JPEG")
        with tempfile.TemporaryDirectory() as folder:
            dest = Path(folder) / "image.webp"
            baker.optimize(buffer.getvalue(), dest, 1280, 80)
            with Image.open(dest) as image:
                self.assertEqual(image.format, "WEBP")
                self.assertEqual(image.size, (1280, 720))
                self.assertFalse(image.getexif())

    def test_small_thumbnails_are_not_upscaled(self):
        buffer = io.BytesIO()
        Image.new("RGB", (120, 180), "red").save(buffer, "PNG")
        with tempfile.TemporaryDirectory() as folder:
            dest = Path(folder) / "image.webp"
            baker.optimize(buffer.getvalue(), dest, 500, 80)
            with Image.open(dest) as image:
                self.assertEqual(image.size, (120, 180))

    def test_compact_paths_expand_and_existing_local_files_are_not_downloaded(self):
        self.assertEqual(baker.source_url("/backdrop.jpg", "w1280"), "https://image.tmdb.org/t/p/w1280/backdrop.jpg")
        self.assertIsNone(baker.source_url("/local-media/movies/x.webp", "w500"))

    def test_resume_does_not_request_an_already_baked_image(self):
        url = "https://example.org/poster.jpg"
        with tempfile.TemporaryDirectory() as folder, patch.object(baker, "OUT", Path(folder)), patch.object(baker, "session") as session:
            name = f"poster-{baker.hashlib.sha1(url.encode()).hexdigest()[:20]}.webp"
            Image.new("RGB", (10, 10)).save(Path(folder) / name, "WEBP")
            _, local, error = baker.bake(url, "poster", 500, 80)
            self.assertEqual(local, f"/local-media/movies/{name}")
            self.assertIsNone(error)
            session.assert_not_called()

    def test_missing_image_is_reported_without_creating_a_local_reference(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(baker, "OUT", Path(folder)), patch.object(baker, "session") as session:
            session.return_value.get.return_value.status_code = 404
            _, local, error = baker.bake("https://example.org/missing.jpg", "poster", 500, 80)
            self.assertIsNone(local)
            self.assertEqual(error, "404")
            self.assertEqual(list(Path(folder).iterdir()), [])


if __name__ == "__main__":
    unittest.main()