"""A made-up life to try: Irene Brooks, who doesn't exist. Her exports (demo/exports) come inside the Mac App Store version,
so it can be tried without any data of your own. Her page opens in its own window, and questions are about her until you stop.
Nothing of hers is written into your folders, your settings, your faces or your page.
"""
try:  # installed with pip: part of the selfkeeper package
    from . import macstore, selfkeeper
except ImportError:  # run as a script from this folder
    import macstore
    import selfkeeper

PERSON = "Irene Brooks"
TITLE = f"The made-up life of {PERSON}"


class SampleApi:
    """The made-up life, for the window. While _irene is set, questions and Send to my phone are about her."""
    _irene, _irene_window = None, None

    def sample_there(self):
        return macstore.on() and bool(macstore.sample())

    def sample_start(self):
        """Reads her exports, opens her page, and answers about her until sample_end()."""
        if not self.sample_there():
            return {"error": "The made-up life isn't in this copy of Selfkeeper."}
        try:
            from . import ask
        except ImportError:
            import ask
        try:
            life = selfkeeper.build(macstore.sample(), [PERSON])
            page = selfkeeper.render(life, TITLE)
        except Exception as error:  # said in plain words in the window, not as a crash
            return {"error": str(error)}
        self._stop_offer()
        self._irene = {"life": life, "records": ask.records(life), "page": page}
        self.sample_open()
        return {"person": PERSON}

    def sample_open(self):
        """Her page, in a window of its own: a new one, or the one that's still open."""
        if not self._irene:
            return
        if self._irene_window:
            self._irene_window.show()
            return
        import webview
        window = webview.create_window(TITLE, html=self._irene["page"], width=880, height=820, min_size=(480, 480), text_select=True)

        def closed(*_):
            if self._irene_window is window:
                self._irene_window = None

        window.events.closed += closed
        self._window.events.closed += self._close_sample  # it doesn't stay behind when Selfkeeper's own window closes
        self._irene_window = window

    def sample_end(self):
        """Back to your own data: her window closes, and the file made for a phone goes."""
        self._stop_offer()
        self._irene = None
        self._close_sample()
        self._sample_file().unlink(missing_ok=True)

    def _close_sample(self, *_):
        window, self._irene_window = self._irene_window, None
        if window:
            window.destroy()

    def _sample_file(self):
        """What Send to my phone offers of her life: with the app's own files, never next to your page."""
        return macstore.collect.data_folder() / "made-up-life.selfkeeper.json"

    def _stop_offer(self):
        if self._offer:
            self._offer.stop()
            self._offer = None
