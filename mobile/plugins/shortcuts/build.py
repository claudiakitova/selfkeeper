"""Writes the shortcut that hands messages and notes to Selfkeeper, "Bring to Selfkeeper", step by step.

    python build.py some/folder --unsigned            # writes it, on any computer
    python build.py some/folder                       # writes and signs it, on a Mac that is signed in to iCloud

An iPhone opens only a signed shortcut, and Apple signs one only for someone signed in to iCloud, so the one the app gives
is behind an iCloud link (SHORTCUT in src/core/bring.ts), put together by hand on an iPhone with iOS 27. This writes the
same steps, so what the shortcut does can be read here. The app also has the signed file from behind that link, for when
Apple's server doesn't answer (assets/shortcut/bring.shortcut, from signedShortcut in icloud.com/shortcuts/api/records/ and
the link's number). A new link needs its file too, and so does a new year: this one's certificate ends on January 18, 2028.

Once for messages and once for notes, it asks the app how many days back to look (WhatToBring.swift), finds what is that
new, writes every one as a dictionary (src/core/shortcut.ts reads them), and passes them all as one text to the app's
action "Add to Selfkeeper" (AddToSelfkeeper.swift). Nothing in it goes to the network. It ends on Nothing: what a shortcut
ends on is handed to the app that started it, and the phone would ask about that too.
"""
import argparse
import plistlib
import subprocess
import uuid
from pathlib import Path

SELFKEEPER = {"BundleIdentifier": "io.github.claudiakitova.selfkeeper", "Name": "Selfkeeper", "TeamIdentifier": "98PM5SR8B6"}
MESSAGES = {"BundleIdentifier": "com.apple.MobileSMS", "Name": "Messages", "TeamIdentifier": "0000000000"}
NOTES = {"BundleIdentifier": "com.apple.mobilenotes", "Name": "Notes", "TeamIdentifier": "0000000000"}
NAME = "Bring to Selfkeeper"  # the app starts it by this name (src/core/bring.ts)
HERE = "\ufffc"  # where a variable stands in a text


class Shortcut:
    """A shortcut's actions, in order. Each method adds one and gives back what comes out of it, for the ones after it."""

    def __init__(self, name):
        self.name, self.actions = name, []

    def add(self, action, output=None, **parameters):
        me = self.new_id("")  # the same each time, so a new copy differs only where I changed it
        self.actions.append({"WFWorkflowActionIdentifier": action, "WFWorkflowActionParameters": {"UUID": me, **parameters}})
        return {"Type": "ActionOutput", "OutputUUID": me, "OutputName": output or "Result"}

    def new_id(self, what):
        return str(uuid.uuid5(uuid.NAMESPACE_URL, f"{self.name}{what} {len(self.actions)}")).upper()

    def each(self, things):
        """Everything until end() is done with each of them, which is then Repeat Item."""
        group = self.new_id(" each")
        self.actions.append({"WFWorkflowActionIdentifier": "is.workflow.actions.repeat.each", "WFWorkflowActionParameters": {
            "GroupingIdentifier": group, "WFControlFlowMode": 0, "WFInput": one(things)}})
        return group

    def end(self, group):
        return self.add("is.workflow.actions.repeat.each", "Repeat Results", GroupingIdentifier=group, WFControlFlowMode=2)

    def put(self, dictionary, key, value):
        """The dictionary with one more field."""
        return self.add("is.workflow.actions.setvalueforkey", "Dictionary", WFDictionary=one(dictionary), WFDictionaryKey=key, WFDictionaryValue=words(value))

    def hand_over(self, every):
        """All of them as one text, a dictionary a line, to Selfkeeper. The iPhone still counts what is in it: a dozen notes
        already needed the switch "Allow Sharing Large Amounts of Data" in its settings (seen on iOS 27)."""
        text = self.add("is.workflow.actions.text.combine", "Combined Text", text=one(every), WFTextSeparator="New Lines")
        ours(self, "AddToSelfkeeper", text=words(text))

    def save(self, folder):
        path = Path(folder) / f"{self.name}.unsigned.shortcut"
        path.write_bytes(plistlib.dumps({
            "WFWorkflowActions": self.actions, "WFWorkflowClientVersion": "4046.0.2.2", "WFWorkflowMinimumClientVersion": 900,
            "WFWorkflowMinimumClientVersionString": "900", "WFWorkflowIcon": {"WFWorkflowIconStartColor": 4274264319, "WFWorkflowIconGlyphNumber": 59511},
            "WFWorkflowImportQuestions": [], "WFWorkflowTypes": [], "WFQuickActionSurfaces": [], "WFWorkflowHasOutputFallback": False,
            "WFWorkflowHasShortcutInputVariables": False, "WFWorkflowInputContentItemClasses": [], "WFWorkflowOutputContentItemClasses": [],
            # runs it whenever Selfkeeper is opened, from iOS 27 on; off until the person turns it on
            "WFWorkflowTriggers": [{"WFTriggerIdentifier": "WFAppInFocusTrigger", "WFTriggerUUID": str(uuid.uuid5(uuid.NAMESPACE_URL, self.name)).upper(),
                                    "WFTriggerSerializedParameters": {"WFSelectedApps": [SELFKEEPER]}}],
        }, fmt=plistlib.FMT_BINARY))
        return path


def one(output):
    """A field that holds one variable and nothing else."""
    return {"Value": output, "WFSerializationType": "WFTextTokenAttachment"}


def words(what):
    """A text field: plain words, or one variable."""
    value = {"string": what} if isinstance(what, str) else {"string": HERE, "attachmentsByRange": {"{0, 1}": what}}
    return {"Value": value, "WFSerializationType": "WFTextTokenString"}


def part(name, identifier=None, *how):
    """A property of the message, or of the note, the repeat is at. A note's goes by the name Shortcuts shows, with its
    identifier beside it."""
    named = {"PropertyUserInfo": {"WFLinkEntityContentPropertyUserInfoPropertyIdentifier": identifier}} if identifier else {}
    return {"Type": "Variable", "VariableName": "Repeat Item",
            "Aggrandizements": [{"Type": "WFPropertyVariableAggrandizement", "PropertyName": name, **named}, *how]}


ISO = {"WFDateFormatStyle": "ISO 8601", "WFISO8601IncludeTime": True}  # the same on a phone in any language


def action_of(app, name):
    return {"AppIntentDescriptor": {**app, "AppIntentIdentifier": name}}


def ours(shortcut, name, output=None, **parameters):
    """One of Selfkeeper's own actions."""
    return shortcut.add(f"{SELFKEEPER['BundleIdentifier']}.{name}", output, **action_of(SELFKEEPER, name), **parameters)


def newer(days, field, **more):
    """Only what has its date in the last so many days."""
    last = {"Property": field, "Operator": 1001, "Removable": True, "Values": {"Number": one(days), "Unit": 16}, **more}  # 16: days
    return {"Value": {"WFActionParameterFilterPrefix": 1, "WFActionParameterFilterTemplates": [last], "WFContentPredicateBoundedDate": False},
            "WFSerializationType": "WFContentPredicateTableTemplate"}


def bring():
    made = Shortcut(NAME)

    days = ours(made, "DaysOfMessages", "Days of messages")
    # the oldest first: the iPhone finds 500 at once, and the app asks again for what came after them
    found = made.add("com.apple.MobileSMS.MessageEntity", "Message", **action_of(MESSAGES, "MessageEntity"),
                     WFContentItemFilter=newer(days, "date", Bounded=True), WFContentItemSortProperty="date", WFContentItemSortOrder="Oldest First")
    group = made.each(found)
    date = made.add("is.workflow.actions.format.date", "Formatted Date", WFDate=words(part("date")), **ISO)
    message = made.add("is.workflow.actions.gettext", "Text", WFTextActionText="{}")
    for key, value in {"date": date, "chat": part("conversation"), "from": part("author"), "text": part("body")}.items():
        message = made.put(message, key, value)
    made.add("is.workflow.actions.getvariable", WFVariable=one(message))
    made.hand_over(made.end(group))

    days = ours(made, "DaysOfNotes", "Days of notes")
    found = made.add("is.workflow.actions.filter.notes", "Note", **action_of(NOTES, "NoteEntity"), WFContentItemFilter=newer(days, "Last Modified Date"))
    group = made.each(found)
    rows = [{"WFItemType": 0, "WFKey": words(key), "WFValue": words(value)} for key, value in {"title": part("Name", "name"), "note": part("Body", "content")}.items()]
    note = made.add("is.workflow.actions.dictionary", "Dictionary",
                    WFItems={"Value": {"WFDictionaryFieldValueItems": rows}, "WFSerializationType": "WFDictionaryFieldValue"})
    made.put(note, "date", part("Creation Date", "creationDate", {"Type": "WFDateFormatVariableAggrandizement", **ISO}))
    made.hand_over(made.end(group))

    made.add("is.workflow.actions.nothing")
    return made


def sign(path):
    """Signed for anyone. `shortcuts sign` doesn't write over a file, and now and then it fails once."""
    signed = path.with_name(path.name.replace(".unsigned", ""))
    signed.unlink(missing_ok=True)
    for again in (True, False):
        done = subprocess.run(["shortcuts", "sign", "--mode", "anyone", "--input", str(path), "--output", str(signed)], capture_output=True, text=True)
        if signed.is_file() and signed.stat().st_size:
            path.unlink()
            return signed
        if not again:
            raise SystemExit(f"Couldn't sign {path.name}: {done.stderr or done.stdout}")


if __name__ == "__main__":
    ask = argparse.ArgumentParser(description="Make the shortcut for Selfkeeper.")
    ask.add_argument("folder")
    ask.add_argument("--unsigned", action="store_true", help="only write it, without signing")
    said = ask.parse_args()
    Path(said.folder).mkdir(parents=True, exist_ok=True)
    written = bring().save(said.folder)
    print(written if said.unsigned else sign(written))
