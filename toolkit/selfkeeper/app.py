#!/usr/bin/env python3
"""Selfkeeper as a window: get your data, choose your exports folder, press one button, and your page opens in the
browser. Then ask questions about your life in the same window. The window is a small web page (pywebview); without
a web engine it falls back to a plain Tk window.

    python app.py                         # the window
    python app.py EXPORTS --out my.html   # no window: the same as selfkeeper.py

.github/workflows/release.yml builds this into a double-click app for Windows and Mac. Nothing is sent anywhere unless you choose Google Gemini for answers, or press Send to my phone (then only to your phone, over your Wi-Fi).
"""
import json
import sys
import threading
import webbrowser
from pathlib import Path

try:  # installed with pip: part of the selfkeeper package
    from . import macstore, sample, selfkeeper
except ImportError:  # run as a script from this folder
    import macstore
    import sample
    import selfkeeper


def show_page(address):
    """In the browser. The Mac App Store version asks macOS itself."""
    if macstore.on():
        macstore.open_page(address)
    else:
        webbrowser.open(address)


def writable(place):
    try:
        test = Path(place) / ".lifekeeper-write-test"
        test.write_text("", encoding="utf-8")
        test.unlink()
        return True
    except OSError:
        return False


def inside(place, exports):
    return Path(exports).resolve() in [Path(place).resolve(), *Path(place).resolve().parents]


def store_page_folder(exports):
    """Mac App Store version: the folder chosen for the page, or None when none was chosen or it can't be used: its drive isn't
    connected, it can't be written, or it's inside the exports now."""
    folder = macstore.collect.load_state().get("page_folder")
    now = macstore.reach(folder) if folder else None
    return Path(now) if now and not inside(now, exports) and writable(now) else None


def page_path(folder):
    """The page goes next to the exports folder, never inside it: the originals stay untouched."""
    chosen = macstore.on() and store_page_folder(folder)
    for place in ([chosen] if chosen else []) + [Path(folder).parent, Path.home() / "Documents", Path.home()]:
        if writable(place):
            return place / "my-life.html"
    raise OSError("There's nowhere to save the page. Try a folder you can write to.")


@macstore.collect.private_copies()  # messages in a zip are read from a temporary copy
def make_page(folder, name):
    life = selfkeeper.build(folder, [name] if name.strip() else [])
    page = selfkeeper.render(life, "My life at a glance")
    if page is None:
        raise ValueError("Nothing with a date was found in that folder. Check that it holds your exports " +
                         ("(Get your data, at the top of this window, says how to get them)." if macstore.on() else "(the guide is in docs/download-your-data)."))
    with macstore.collect.WRITING:
        out = page_path(folder)
        out.write_text(page, encoding="utf-8")
    return out, life


def tk_window():  # the plain window, for computers without a web engine
    import tkinter as tk
    from tkinter import filedialog, messagebox, scrolledtext, ttk

    try:
        from . import ask
    except ImportError:
        import ask

    root = tk.Tk()
    root.title("Selfkeeper")
    try:  # the tree rings in the title bar and taskbar
        try:
            from . import icon_data
        except ImportError:
            import icon_data
        root.iconphoto(True, tk.PhotoImage(data="".join(icon_data.PNG)))
    except Exception:  # an icon is never worth failing over
        pass
    root.geometry("640x760")
    root.minsize(560, 640)
    base = ("Segoe UI", 12) if sys.platform == "win32" else ("Helvetica", 14)
    root.option_add("*Font", base)
    pad = {"padx": 24, "anchor": "w"}
    state = {"folder": None, "records": None}

    tk.Label(root, text="Your life on one page", font=(base[0], base[1] + 8, "bold")).pack(pady=(18, 2), **pad)
    tk.Label(root, text="Put your exports in one folder (zips can stay zipped). Making the page sends nothing anywhere.",
             wraplength=580, justify="left", fg="#555").pack(**pad)

    tk.Label(root, text="1. The folder with your exports").pack(pady=(14, 4), **pad)
    row = tk.Frame(root)
    row.pack(fill="x", padx=24)
    chosen = tk.Label(row, text="not chosen yet", fg="#777", anchor="w")

    def choose():
        folder = filedialog.askdirectory(title="Choose the folder with your exports")
        if folder:
            state["folder"], state["records"] = folder, None
            chosen.config(text=folder, fg="#1d1d1f")
            make.config(state="normal")
            ask_button.config(state="disabled")

    tk.Button(row, text="Choose…", command=choose, width=10).pack(side="left")
    chosen.pack(side="left", padx=10, fill="x", expand=True)

    tk.Label(root, text="2. Your name as it appears in your chats (you can leave it empty)").pack(pady=(12, 4), **pad)
    name = tk.Entry(root, width=40)
    name.pack(**pad)

    status = tk.Label(root, text="", wraplength=580, justify="left", fg="#555")
    progress = ttk.Progressbar(root, mode="indeterminate", length=580)

    def finished(result):
        progress.stop()
        progress.pack_forget()
        make.config(state="normal")
        if isinstance(result, Exception):
            status.config(text="")
            messagebox.showerror("Selfkeeper", str(result))
            return
        out, life = result
        state["records"] = ask.records(life)
        ask_button.config(state="normal")
        status.config(text=f"Done. Your page is saved as {out}. What was read is listed at the end of the page.")
        webbrowser.open(out.as_uri())

    def work(folder, who):
        try:
            result = make_page(folder, who)
        except Exception as error:  # shown to the person in plain words, not as a crash
            result = error
        root.after(0, finished, result)

    def start():
        if not state["folder"]:
            return
        make.config(state="disabled")
        status.config(text="Reading your exports… Big exports can take a few minutes.")
        progress.pack(pady=(8, 0), **pad)
        progress.start(12)
        threading.Thread(target=work, args=(state["folder"], name.get()), daemon=True).start()

    make = tk.Button(root, text="3. Make my page", command=start, state="disabled", width=18)
    make.pack(pady=(14, 0), **pad)
    status.pack(pady=(8, 0), **pad)

    # ---------- ask ----------
    ttk.Separator(root).pack(fill="x", padx=24, pady=(14, 0))
    tk.Label(root, text="4. Ask a question about your life (after the page is made)").pack(pady=(12, 4), **pad)
    question = tk.Entry(root)
    question.pack(fill="x", padx=24)

    WAYS = ["Show my records (no AI, nothing leaves this computer)",
            "Answer with a model on this computer (Ollama)",
            "Answer with Google Gemini (sends matching records to Google)"]
    way = ttk.Combobox(root, values=WAYS, state="readonly")
    way.current(0)
    way.pack(fill="x", padx=24, pady=(8, 0))
    extra_label = tk.Label(root, text="", fg="#555")
    extra = tk.Entry(root, width=44)

    def way_changed(_event=None):
        extra_label.pack_forget()
        extra.pack_forget()
        extra.delete(0, "end")
        if way.current() == 1:
            extra_label.config(text="The model's name in Ollama, for example gemma3")
            extra.config(show="")
        elif way.current() == 2:
            extra_label.config(text="Your Gemini API key (it isn't saved)")
            extra.config(show="•")
        if way.current():
            extra_label.pack(pady=(6, 2), before=ask_button, **pad)
            extra.pack(before=ask_button, **pad)

    way.bind("<<ComboboxSelected>>", way_changed)

    def answered(text):
        ask_button.config(state="normal")
        shown.config(state="normal")
        shown.delete("1.0", "end")
        shown.insert("1.0", text)
        shown.config(state="disabled")

    def think(found, asked, chosen, value):
        write = None
        if chosen == 1:
            write = lambda system, prompt: ask.ollama(system, prompt, value)  # noqa: E731
        elif chosen == 2:
            write = lambda system, prompt: ask.gemini(system, prompt, value)  # noqa: E731
            found = ask.no_chats(found)  # chat lines hold other people's words: they stay on this computer
        try:
            text = ask.answer(found, asked, write)
        except Exception as error:  # a wrong key, no connection, Ollama not running: said in plain words
            text = str(error)
        root.after(0, answered, text)

    def ask_now(_event=None):
        asked, value = question.get().strip(), extra.get().strip()
        if not state["records"] or not asked or str(ask_button["state"]) == "disabled":
            return
        if way.current() and not value:
            answered("Type the model's name first." if way.current() == 1 else "Paste your Gemini API key first. A free key: aistudio.google.com/apikey")
            return
        ask_button.config(state="disabled")
        answered("Looking through your records…")
        ask_button.config(state="disabled")
        threading.Thread(target=think, args=(state["records"], asked, way.current(), value), daemon=True).start()

    ask_button = tk.Button(root, text="Ask", command=ask_now, state="disabled", width=18)
    ask_button.pack(pady=(10, 0), **pad)
    question.bind("<Return>", ask_now)
    shown = scrolledtext.ScrolledText(root, height=9, wrap="word", state="disabled", font=(base[0], base[1] - 1))
    shown.pack(fill="both", expand=True, padx=24, pady=(10, 18))
    root.mainloop()


class FacesApi:
    """The faces add-on, for the window. Without it, the window says how to add it."""

    def _faces(self):
        try:
            from . import faces
        except ImportError:
            import faces
        return faces

    def faces_known(self, folder):
        return selfkeeper.faces_file(folder).is_file()

    def faces_scan(self, folder, name):
        try:
            faces = self._faces()
            report = lambda text: self._window.evaluate_js(f"facesProgress({json.dumps(text)})")  # noqa: E731
            photos, found = faces.scan(folder, [name] if (name or "").strip() else [], progress=report)
            return {"photos": photos, "faces": found}
        except Exception as error:
            return {"error": str(error)}

    def faces_people(self, folder):
        import base64
        try:
            faces = self._faces()
            groups = faces.people(folder)[:60]
            pictures = faces.crops(folder, [face for group in groups for face in group["faces"][:6]])
            return {"groups": [{"person": group["person"], "name": group["name"], "photos": group["photos"],
                                "faces": ["data:image/jpeg;base64," + base64.b64encode(pictures[face]).decode()
                                          for face in group["faces"][:6] if face in pictures]} for group in groups]}
        except Exception as error:
            return {"error": str(error)}

    def faces_name(self, folder, person, name):
        return self._faces().name(folder, person, name or "")

    def faces_hide(self, folder, person):
        return self._faces().hide(folder, person)

    def faces_kept(self):
        """Mac App Store version: whether there's anything for Delete all faces to delete."""
        return macstore.on() and bool(macstore.kept_faces())

    def faces_delete(self):
        """Mac App Store version, where the faces are among the app's own files, out of sight."""
        try:
            macstore.delete_faces()
        except OSError as error:
            return {"error": f"The faces couldn't be deleted: {error}"}
        return {"ok": True}


class CollectApi:
    """Getting your data, for the window: the services' pages, exports waiting in Downloads, and iPhone backups."""

    def _modules(self):
        try:
            from . import collect, iphone
        except ImportError:
            import collect
            import iphone
        return collect, iphone

    def collect_state(self):
        collect, _ = self._modules()
        state = collect.load_state()
        folder, away = state.get("folder"), None
        if folder and macstore.on():  # one that can't be opened now is still the person's folder: the window says so
            now = macstore.reach(folder, mount=False)
            folder, away = now or folder, None if now else self._away(folder)
        elif folder and not Path(folder).is_dir():
            folder = None
        return {"folder": folder, "away": away, "watch": bool(state.get("watch")), "also": state.get("also"),
                "store": macstore.on(), "placed": macstore.on() and bool(state.get("page_folder")), "services": collect.services(state), "mac": sys.platform == "darwin", "downloads": str(collect.downloads_folder())}

    def _away(self, folder):
        return (f"Your exports folder can't be opened now: {folder}. If it's on a drive, connect the drive and try again. "
                "Or press Choose folder and choose it again.")

    def reach_folder(self, folder):
        """The exports folder, where it is now, or why it can't be opened. Only the Mac App Store version needs to ask."""
        now = macstore.reach(folder) if macstore.on() else folder
        return {"folder": now} if now else {"error": self._away(folder)}

    def remember_folder(self, folder):
        collect, _ = self._modules()
        state = collect.load_state()
        state["folder"] = folder
        collect.save_state(state)

    def set_watch(self, on):
        collect, _ = self._modules()
        state = collect.load_state()
        state["watch"] = bool(on)
        collect.save_state(state)

    def also_look(self, on):
        """The second place where copies arrive: chosen in the system's own window, or none."""
        collect, _ = self._modules()
        folder = self.choose_folder() if on else None
        if on and not folder:
            return {"also": collect.load_state().get("also")}
        try:
            return {"also": collect.also_look(folder)}
        except ValueError as error:
            return {"also": collect.load_state().get("also"), "error": str(error)}

    def mark_asked(self, key, on):
        collect, _ = self._modules()
        return collect.mark_asked(key, bool(on))

    def open_url(self, url):
        if isinstance(url, str) and url.startswith("https://"):
            show_page(url)

    def downloads_waiting(self):
        collect, _ = self._modules()
        also = macstore.on() and collect.load_state().get("also")
        away = also and not macstore.reach(also, mount=False)  # then Downloads is still looked at
        try:
            return {"items": [dict(item, size=collect.size_text(item["size"])) for item in collect.waiting(collect.downloads_folder() if away else None)],
                    "away": f"The other folder you chose can't be opened now: {also}. If it's on a drive, connect the drive" if away else None}
        except OSError as error:
            return {"error": f"Couldn't look for your exports: {error}"}

    def move_download(self, path, folder):
        collect, _ = self._modules()
        try:
            return {"to": str(collect.move(path, folder)), "services": collect.services()}
        except (ValueError, OSError) as error:
            return {"error": str(error)}

    def _store_backups(self):
        """Mac App Store version: the folder with the iPhone backups, chosen by the person once."""
        folder = macstore.collect.load_state().get("backups_folder")
        return [Path(folder)] if folder and not macstore.missing(folder) else None

    def _said(self, problem, what):
        """What went wrong, for the window. In the store version the folder a person opens is all the permission there is, so
        when macOS refuses one, it's opened again, and after that a copy of it."""
        if not macstore.on() or not isinstance(problem, self._modules()[1].Refused):
            return macstore.in_mac_words(problem)
        if what == "backups":
            self._keep("backups_folder", None)  # so that Find backups asks for the folder again
        self._refused[what] = self._refused.get(what, 0) + 1
        start = "macOS didn't let Selfkeeper read " + ("your contacts. " if what == "contacts" else "this folder. ")
        press = {"messages": "Press Copy again", "contacts": "Press Copy again", "backups": "Press Find backups again"}[what]
        if self._refused[what] == 1:
            return start + press + (", then Open in both windows" if what == "contacts" else ", then Open") + ", without clicking anything inside."
        folder = {"messages": "Messages", "contacts": "Application Support/AddressBook", "backups": "Application Support/MobileSync/Backup"}[what]
        return (f"{start}In Finder, choose Go → Go to Folder, type ~/Library/{folder}, copy that folder to your Desktop, "
                f"{press[0].lower() + press[1:]} and choose the copy {'in the second window' if what == 'contacts' else 'there'}.")

    def _wrong_folder(self, what, start, again):
        """For a folder without what was looked for. After a second refusal the person looks for the copy they made."""
        return start + (f" Press {again} again and choose the copy you made." if self._refused.get(what, 0) > 1 else
                        f" Press {again} again, then Open, without choosing another folder.")

    def iphone_backups(self):
        _, iphone = self._modules()
        try:
            if not macstore.on():
                return {"backups": iphone.backups()}
            chosen = macstore.collect.load_state().get("backups_folder")
            away = chosen and not macstore.reach(chosen) and macstore.missing(chosen)
            if away and self._told != chosen:  # said once, and then it asks for another folder
                self._told = chosen
                return {"error": f"The folder with your backups can't be opened now: {chosen}. Connect its drive, or choose another folder: "
                                 "either way, press Find backups again."}
            if self._store_backups():
                try:
                    return {"backups": iphone.backups(self._store_backups())}
                except iphone.Refused:  # the permission from before is gone: ask again
                    self._keep("backups_folder", None)
            usual = macstore.real_home() / "Library" / "Application Support" / "MobileSync" / "Backup"
            if macstore.missing(usual) and not away:  # no iPhone was ever backed up here, so there's nothing to choose
                return {"backups": []}
            folder = self.choose_folder(usual, keep=False)
            if not folder:
                return {"error": "To find your backups, press Find backups again, then Open in the window that appears."}
            found = iphone.backups([Path(folder)])
            if found:
                self._remember(folder)
                self._keep("backups_folder", folder)
            elif Path(folder) != usual:
                return {"error": self._wrong_folder("backups", "There are no iPhone backups in that folder.", "Find backups")}
            self._refused.pop("backups", None)
            return {"backups": found}
        except iphone.Problem as problem:
            return {"error": self._said(problem, "backups")}

    def _store_messages(self, iphone, folder, report):
        """Mac App Store version: copies Messages from the two folders the person opens in the system's own window."""
        library = macstore.real_home() / "Library"
        messages = self.choose_folder(library / "Messages", keep=False)
        if not messages:
            return {"error": "To copy your messages, press Copy again, then Open in the window that appears."}
        if not iphone.has_messages(messages):
            return {"error": "There are no messages in Messages on this Mac." if Path(messages) == library / "Messages" else
                    self._wrong_folder("messages", "Your messages aren't in that folder.", "Copy")}
        books = self.choose_folder(library / "Application Support" / "AddressBook", keep=False)
        result = iphone.copy_mac(folder, progress=report, messages=messages, books=books)
        self._refused.pop("messages", None)
        if result["refused"]:
            return dict(result, nameless=self._said(iphone.mac_permission(), "contacts"))
        if result["names"]:
            self._refused.pop("contacts", None)
        return result

    def iphone_copy(self, backup_id, folder, password, photos=False):
        _, iphone = self._modules()
        report = lambda text: self._window.evaluate_js(f"iphoneProgress({json.dumps(text)})")  # noqa: E731
        try:
            if backup_id == "mac":
                return self._store_messages(iphone, folder, report) if macstore.on() else iphone.copy_mac(folder, progress=report)
            chosen = [item for item in iphone.backups(self._store_backups() if macstore.on() else None) if item["id"] == backup_id]
            if not chosen:
                return {"error": "That backup isn't on this computer anymore."}
            return iphone.copy_backup(chosen[0], folder, password or None, progress=report, photos=bool(photos))
        except iphone.Problem as problem:
            return {"error": self._said(problem, "messages" if backup_id == "mac" else "backups")}
        except Exception as error:  # a damaged backup or a full disk, said in plain words
            return {"error": f"The copy didn't finish: {error}"}


class Api(FacesApi, CollectApi, sample.SampleApi):
    """What the window's page can ask Python to do. Each call runs in its own thread, so the window stays responsive."""

    def __init__(self):
        self._window, self._out, self._records, self._life, self._offer = None, None, None, None, None
        self._told = None  # the chosen folder that was last said to be out of reach
        self._refused = {}  # how often macOS refused "messages", "contacts" and "backups" since they were last read

    def choose_folder(self, start=None, keep=True):
        import webview
        if start and macstore.on():  # past the library's own check that this folder exists: the system's window can open folders that the sandbox hides from the app
            chosen = self._window.gui.create_file_dialog(webview.FileDialog.FOLDER, str(start), False, "", (), self._window.uid)
        else:
            chosen = self._window.create_file_dialog(webview.FileDialog.FOLDER)
        if chosen and keep and macstore.on():
            self._remember(chosen[0])
        return chosen[0] if chosen else None

    def _remember(self, folder):
        try:
            macstore.remember(folder)
        except OSError:  # no permission for the next start, but this folder stays open until Selfkeeper closes
            pass

    def _keep(self, key, folder):
        state = macstore.collect.load_state()
        state[key] = str(folder) if folder else None
        macstore.collect.save_state(state)

    def page_folder(self, folder):
        """Mac App Store version: asks where the page goes, once and whenever that folder can't be used. {"ok": True} when it's known."""
        if not macstore.on() or store_page_folder(folder):
            self._told = None
            return {"ok": True}
        before = macstore.collect.load_state().get("page_folder")
        if before and self._told != before:  # said once, and then it asks for another folder
            self._told = before
            if inside(before, folder):
                return {"error": f"The folder for your page is inside your exports now: {before}. Press Make my page again to choose another one."}
            return {"error": f"The folder for your page can't be used now: {before}. Connect its drive, or choose another folder: either way, press Make my page again."}
        chosen = self.choose_folder(Path(folder).parent, keep=False)
        if not chosen:
            return {"error": "Choose a folder for your page, then press Make my page again."}
        if inside(chosen, folder):
            return {"error": "Choose a folder outside your exports. Selfkeeper never adds its own files to them."}
        if not writable(chosen):
            return {"error": "Selfkeeper can't save your page in that folder. Press Make my page again and choose another one."}
        self._remember(chosen)
        try:
            self._keep("page_folder", chosen)
        except OSError as error:
            return {"error": f"Your page can't be saved: {error}"}
        return {"ok": True}

    def make_page(self, folder, name):
        if self._offer:  # a link from before has the old page in it
            self._offer.stop()
        try:
            out, life = make_page(folder, name or "")
        except Exception as error:  # said in plain words in the window, not as a crash
            return {"error": str(error)}
        try:
            from . import ask
        except ImportError:
            import ask
        self._out, self._records, self._life = out, ask.records(life), life
        show_page(out.as_uri())
        return {"out": str(out)}

    def open_page(self):
        if self._out:
            show_page(self._out.as_uri())

    def send_to_phone(self):
        """Puts everything on the page into one file next to it and offers it on the home Wi-Fi (send.py): a QR code to scan."""
        try:
            from . import qr, send
        except ImportError:
            import qr
            import send
        life = self._irene["life"] if self._irene else self._life
        if not life:
            return {"error": "Make your page first."}
        if self._offer:
            self._offer.stop()
        path = self._sample_file() if self._irene else self._out.with_name("my-life.selfkeeper.json")
        try:
            with macstore.collect.WRITING:
                path.write_text(json.dumps(selfkeeper.snapshot(life), ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
            self._offer = send.Offer(path)
        except OSError as error:
            return {"error": str(error)}
        return {"qr": qr.svg(self._offer.link), "link": self._offer.link, "until": self._offer.until, "trust": send.TRUST, "file": str(path)}

    def phone_status(self):
        return self._offer.status if self._offer else "none"

    def ask(self, question, mode, value):
        try:
            from . import ask
        except ImportError:
            import ask
        write, found = None, (self._irene["records"] if self._irene else self._records) or []
        if mode == "ollama":
            write = lambda system, prompt: ask.ollama(system, prompt, value)  # noqa: E731
        elif mode == "gemini" and not macstore.on():  # the store version sends nothing to anyone
            write = lambda system, prompt: ask.gemini(system, prompt, value)  # noqa: E731
            found = ask.no_chats(found)  # chat lines hold other people's words: they stay on this computer
        try:
            return {"text": ask.answer(found, question, write)}
        except Exception as error:  # a wrong key, Ollama not running, no connection
            return {"error": macstore.in_mac_words(error)}


def store_start():
    """What's different in the Mac App Store version, set once at the start."""
    try:
        from . import faces
    except ImportError:
        import faces
    macstore.forget_unused()
    macstore.restore()
    macstore.read_heic()
    selfkeeper.FACES_FILE, faces.PACKED = macstore.faces_file, macstore.packed_models()
    macstore.say_it_for_a_mac(selfkeeper)


def web_window():
    """The window as a small web page in a native window: the same look as the page it makes."""
    import webview
    try:
        from . import webui
    except ImportError:
        import webui
    if macstore.on():
        store_start()
    api = Api()
    api._window = webview.create_window("Selfkeeper", html=webui.page(macstore.on()), js_api=api, width=700, height=880,
                                       min_size=(560, 640))
    if sys.platform == "darwin":  # Close and Quit end a long read too. Python would wait for it, with no window
        api._window.events.closing += macstore.collect.leave
    webview.start(dress, (api._window,))
    if sys.platform == "darwin":
        macstore.collect.leave()


def dress(window):
    """What the window still needs from each system once it's there."""
    windows_icon()
    mac_menus(window)


def mac_menus(window):
    """On a Mac: Close, Minimize and Zoom, and Undo and Redo, in the menus and on their usual keys. The library brings only
    the app's own menu, Edit without Undo, and View."""
    if sys.platform != "darwin":
        return
    try:
        import AppKit
        from PyObjCTools import AppHelper
    except ImportError:  # a menu is never worth failing over
        return

    def add():
        try:
            app = AppKit.NSApplication.sharedApplication()
            bar = app.mainMenu()
            for item in bar.itemArray():
                menu = item.submenu()
                if menu and menu.indexOfItemWithTarget_andAction_(None, "copy:") >= 0:
                    menu.insertItemWithTitle_action_keyEquivalent_atIndex_("Undo", "undo:", "z", 0)
                    menu.insertItemWithTitle_action_keyEquivalent_atIndex_("Redo", "redo:", "Z", 1)
                    menu.insertItem_atIndex_(AppKit.NSMenuItem.separatorItem(), 2)
            menu = AppKit.NSMenu.alloc().initWithTitle_("Window")
            for title, action, key in (("Close", "performClose:", "w"), ("Minimize", "performMiniaturize:", "m"), ("Zoom", "performZoom:", "")):
                menu.addItemWithTitle_action_keyEquivalent_(title, action, key)
            item = AppKit.NSMenuItem.alloc().init()
            item.setSubmenu_(menu)
            bar.addItem_(item)
            app.setWindowsMenu_(menu)
        except Exception:
            pass

    window.events.shown.wait(20)
    AppHelper.callAfter(add)  # menus belong to the main thread


def windows_icon():
    """On Windows the window shows the program's icon, which is Python's when run as a script or installed with pip.
    Put the tree rings there instead. Anywhere else, or if anything goes wrong, nothing happens."""
    if sys.platform != "win32":
        return
    try:
        import ctypes
        import time
        icon = Path(__file__).with_name("icon.ico")
        if not icon.is_file():
            return
        user32 = ctypes.windll.user32
        for _ in range(50):  # the window appears a moment after start
            hwnd = user32.FindWindowW(None, "Selfkeeper")
            if hwnd:
                break
            time.sleep(0.1)
        for size, which in ((16, 0), (32, 1)):  # small and big icons (WM_SETICON = 0x80)
            handle = user32.LoadImageW(None, str(icon), 1, size, size, 0x10)  # IMAGE_ICON, LR_LOADFROMFILE
            if handle:
                user32.SendMessageW(hwnd, 0x80, which, handle)
    except Exception:
        pass


def window():
    macstore.collect.empty_work()
    try:
        web_window()
    except Exception:  # no web engine here (pywebview or WebView2 missing): the plain window still works
        if macstore.on():  # a Mac always has one, and the store version comes without the plain window
            raise
        tk_window()


def main():
    if len(sys.argv) > 1:  # with arguments it's the command line, exactly like selfkeeper.py
        selfkeeper.main()
    else:
        window()


if __name__ == "__main__":
    main()
