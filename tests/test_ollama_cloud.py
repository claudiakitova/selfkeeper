"""Ollama's cloud models run on its servers, so Ask and the twin refuse them before anything of mine is sent."""
import io
import json
import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "toolkit" / "selfkeeper"))
import ask  # noqa: E402


class CloudModels(unittest.TestCase):
    def asked(self, model, about):
        """Asks with a made-up Ollama; gives the addresses that were called, and what came back or was refused."""
        called = []

        def answer(request, timeout=0):
            called.append(request.full_url.rsplit("/", 1)[1])
            return io.BytesIO(json.dumps(about if called[-1] == "show" else {"message": {"content": "ok"}}).encode())

        with mock.patch.object(ask.urllib.request, "urlopen", answer):
            try:
                return called, ask.ollama("system", "my records", model)
            except RuntimeError as error:
                return called, str(error)

    def test_a_cloud_name_is_refused_before_any_call(self):
        for model in ("gpt-oss:120b-cloud", "glm:cloud", " Kimi:Cloud "):
            called, said = self.asked(model, {})
            self.assertEqual(called, [])
            self.assertIn("would leave this computer", said)

    def test_a_model_kept_elsewhere_is_refused_before_my_records_are_sent(self):
        called, said = self.asked("mine", {"remote_host": "https://ollama.com:443", "remote_model": "gpt-oss:120b"})
        self.assertEqual(called, ["show"])
        self.assertIn("would leave this computer", said)

    def test_a_model_on_this_computer_answers(self):
        self.assertEqual(self.asked("gemma3", {"details": {}}), (["show", "chat"], "ok"))


if __name__ == "__main__":
    unittest.main()
