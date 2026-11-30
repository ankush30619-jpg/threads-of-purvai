import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
import renders  # noqa: E402

REAL = json.loads((ROOT / 'manifest.json').read_text(encoding='utf-8'))
TINY = {**REAL, 'masterSize': [90, 160], 'webSizes': {'std': [45, 80], 'zoom': [72, 128]}}
JACKET = 'crepe-merlot/front__jacket__closure-single__lapel-notch.png'


def layer_image(size=(90, 160), box=(20, 40, 70, 120)):
    image = Image.new('RGBA', size, (0, 0, 0, 0))
    ImageDraw.Draw(image).rectangle(box, fill=(120, 40, 50, 255))
    return image


class Delivery(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.masters = self.root / 'masters'
        for key in renders.expected_files(TINY):
            self.save(key + '.png', layer_image())

    def save(self, name, image, **kwargs):
        path = self.masters / name
        path.parent.mkdir(parents=True, exist_ok=True)
        image.save(path, **kwargs)

    def problems(self):
        return renders.check(TINY, self.masters)

    def assert_only_problem(self, *words):
        found = self.problems()
        self.assertEqual(len(found), 1, found)
        for word in words:
            self.assertIn(word, found[0])

    def test_complete_delivery_passes(self):
        self.assertEqual(self.problems(), [])

    def test_missing_file_is_named(self):
        (self.masters / JACKET).unlink()
        self.assert_only_problem(JACKET, 'missing')

    def test_misnamed_file_is_reported(self):
        self.save('crepe-merlot/front_jacket_final.png', layer_image())
        self.assert_only_problem('front_jacket_final.png', 'unexpected')

    def test_wrong_size(self):
        self.save(JACKET, layer_image(size=(80, 160)))
        self.assert_only_problem(JACKET, '80x160')

    def test_no_transparency_channel(self):
        self.save(JACKET, layer_image().convert('RGB'))
        self.assert_only_problem(JACKET, 'RGBA')

    def test_background_left_in(self):
        self.save(JACKET, Image.new('RGBA', (90, 160), (255, 255, 255, 255)))
        self.assert_only_problem(JACKET, 'background')

    def test_empty_layer(self):
        self.save(JACKET, Image.new('RGBA', (90, 160), (0, 0, 0, 0)))
        self.assert_only_problem(JACKET, 'empty')

    def test_shape_that_drifts_between_fabrics(self):
        self.save(JACKET, layer_image(box=(23, 40, 73, 120)))
        self.assert_only_problem(JACKET, 'shape')

    def test_corrupt_file_is_reported_not_crashed_on(self):
        (self.masters / JACKET).write_bytes(b'not a picture')
        self.assert_only_problem(JACKET, 'cannot be read')

    def test_build_writes_both_web_sizes_with_transparency(self):
        web = self.root / 'web'
        renders.build(TINY, self.masters, web)
        for size, expected in TINY['webSizes'].items():
            files = sorted((web / size).rglob('*.webp'))
            self.assertEqual(len(files), len(renders.expected_files(TINY)))
            with Image.open(files[0]) as image:
                self.assertEqual(list(image.size), expected)
                self.assertEqual(image.mode, 'RGBA')

    def test_build_refuses_a_broken_delivery(self):
        (self.masters / JACKET).unlink()
        with self.assertRaises(renders.DeliveryError):
            renders.build(TINY, self.masters, self.root / 'web')
        self.assertFalse((self.root / 'web').exists())


class SameNamesAsWebsite(unittest.TestCase):
    def test_checker_and_engine_expect_identical_files(self):
        manifest = {**REAL, 'views': ['front', 'back'],
                    'options': {**REAL['options'], 'lapel': ['notch', 'peak'], 'closure': ['single', 'double']}}
        script = ("import {expectedFiles} from './engine/layers.mjs';"
                  "console.log(JSON.stringify(expectedFiles(JSON.parse(process.argv[1]))))")
        result = subprocess.run(['node', '--input-type=module', '-e', script, json.dumps(manifest)],
                                cwd=ROOT, capture_output=True, text=True, check=True)
        self.assertEqual(renders.expected_files(manifest), json.loads(result.stdout))


if __name__ == '__main__':
    unittest.main()
