import io
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from acquire import download, valid_csv

class AcquisitionTests(unittest.TestCase):
    def test_reuse_and_duplicate_content(self):
        with tempfile.TemporaryDirectory() as d, patch("acquire.get",side_effect=lambda url:io.BytesIO(b"field,value\nfoo,1\n")) as fetch:
            result=download("https://example.invalid",d,"test",valid_csv,"2026-01-01")
            self.assertEqual(result["status"],"downloaded")
            self.assertEqual(download("https://example.invalid",d,"test",valid_csv,"2026-01-01")["status"],"already_verified")
            self.assertEqual(fetch.call_count,1)
            self.assertEqual(download("https://example.invalid",d,"test",valid_csv,"2026-01-02")["status"],"duplicate_content")
            self.assertEqual(len(list(Path(d).glob("*.csv"))),1)
    def test_invalid_response_no_receipt(self):
        with tempfile.TemporaryDirectory() as d, patch("acquire.get",return_value=io.BytesIO(b"<html>Error</html>")):
            with self.assertRaises(ValueError):
                download("https://example.invalid",d,"test",valid_csv,"2026-01-01")
            self.assertEqual(list(Path(d).iterdir()),[])

if __name__=="__main__":
    unittest.main()
