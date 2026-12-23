"""Makes the two shortcuts that hand messages and notes to Selfkeeper: "Messages to Selfkeeper" and "Notes to Selfkeeper".

    python build.py some/folder --unsigned            # writes them, on any computer
    python build.py some/folder                       # writes and signs them, on a Mac that is signed in to iCloud

An iPhone opens only a signed shortcut, and Apple signs one only for someone signed in to iCloud, so GitHub's Macs can't.
Where the signed ones are goes into SHORTCUTS in site/build.py, and the app's page opens that. Each shortcut finds its
things, writes every one as a dictionary (src/core/shortcut.ts reads them), and passes them all as one text to the app's
action "Add to Selfkeeper" (AddToSelfkeeper.swift). Nothing in them goes to the network. How the Mac's Shortcuts shows
them was checked on macOS 26.
"""
import argparse
import plistlib
import subprocess
import uuid
from pathlib import Path

SELFKEEPER = {"BundleIdentifier": "io.github.claudiakitova.selfkeeper", "Name": "Selfkeeper", "TeamIdentifier": "98PM5SR8B6"}
MESSAGES = {"BundleIdentifier": "com.apple.MobileSMS", "Name": "Messages", "TeamIdentifier": "0000000000"}
DAYS = 7  # how many days of messages one run hands over
HERE = "\ufffc"  # where a variable stands in a text


class Shortcut:
    """A shortcut's actions, in order. Each method adds one and gives back what comes out of it, for the ones after it."""

    def __init__(self, name):
        self.name, self.actions = name, []

    def add(self, action, output=None, **parameters):
        me = str(uuid.uuid5(uuid.NAMESPACE_URL, f"{self.name} {len(self.actions)}")).upper()  # the same each time, so a new copy differs only where I changed it
        self.actions.append({"WFWorkflowActionIdentifier": action, "WFWorkflowActionParameters": {"UUID": me, **parameters}})
        return {"Type": "ActionOutput", "OutputUUID": me, "OutputName": output or "Result"}

    def note(self, words):
        self.add("is.workflow.actions.comment", WFCommentActionText=words)

    def days_ago(self, days):
        now = self.add("is.workflow.actions.date", "Date", WFDateActionMode="Current Date")
        length = {"Value": {"Magnitude": str(days), "Unit": "days"}, "WFSerializationType": "WFQuantityFieldValue"}
        return now, self.add("is.workflow.actions.adjustdate", "Adjusted Date", WFDate=words(now), WFAdjustOperation="Subtract", WFDuration=length)

    def each(self, things, fields):
        """A dictionary for each thing: {key: [the property's path in it, and what it is read as]}. All of them in one text."""
        group = str(uuid.uuid5(uuid.NAMESPACE_URL, f"{self.name} each")).upper()
        item = self.add("is.workflow.actions.repeat.each", "Repeat Item", GroupingIdentifier=group, WFControlFlowMode=0, WFInput=one(things))
        rows = [{"WFItemType": 0, "WFKey": words(key), "WFValue": words({**item, "Aggrandizements": how})} for key, how in fields.items()]
        self.add("is.workflow.actions.dictionary", "Dictionary",
                 WFItems={"Value": {"WFDictionaryFieldValueItems": rows}, "WFSerializationType": "WFDictionaryFieldValue"})
        every = self.add("is.workflow.actions.repeat.each", "Repeat Results", GroupingIdentifier=group, WFControlFlowMode=2)
        # as one text, a dictionary a line. The iPhone still counts what is in it: a dozen already need the switch
        # "Allow Sharing Large Amounts of Data" in its settings (seen on iOS 27)
        return self.add("is.workflow.actions.text.combine", "Combined Text", text=one(every), WFTextSeparator="New Lines")

    def save(self, folder):
        path = Path(folder) / f"{self.name}.unsigned.shortcut"
        path.write_bytes(plistlib.dumps({
            "WFWorkflowActions": self.actions, "WFWorkflowClientVersion": "4046.0.2.2", "WFWorkflowMinimumClientVersion": 900,
            "WFWorkflowMinimumClientVersionString": "900", "WFWorkflowIcon": {"WFWorkflowIconStartColor": 4274264319, "WFWorkflowIconGlyphNumber": 59511},
            "WFWorkflowImportQuestions": [], "WFWorkflowTypes": [], "WFQuickActionSurfaces": [], "WFWorkflowHasOutputFallback": False,
            "WFWorkflowHasShortcutInputVariables": False, "WFWorkflowInputContentItemClasses": [], "WFWorkflowOutputContentItemClasses": [],
        }, fmt=plistlib.FMT_BINARY))
        return path


def one(output):
    """A field that holds one variable and nothing else."""
    return {"Value": output, "WFSerializationType": "WFTextTokenAttachment"}


def words(what):
    """A text field: plain words, or one variable."""
    value = {"string": what} if isinstance(what, str) else {"string": HERE, "attachmentsByRange": {"{0, 1}": what}}
    return {"Value": value, "WFSerializationType": "WFTextTokenString"}


def part(identifier, name=None):
    """A property of a message, or of a note: those go by the name Shortcuts shows, and by the identifier alone they are lost."""
    return {"Type": "WFPropertyVariableAggrandizement", "PropertyName": name or identifier,
            "PropertyUserInfo": {"WFLinkEntityContentPropertyUserInfoPropertyIdentifier": identifier}}


AS_TEXT = {"Type": "WFCoercionVariableAggrandizement", "CoercionItemClass": "WFStringContentItem"}
AS_NUMBER = {"Type": "WFCoercionVariableAggrandizement", "CoercionItemClass": "WFNumberContentItem"}  # a date as seconds, the same in every language


def action_of(app, name):
    return {"AppIntentDescriptor": {**app, "AppIntentIdentifier": name}}


def hand_over(shortcut, text):
    shortcut.add(f"{SELFKEEPER['BundleIdentifier']}.AddToSelfkeeper", **action_of(SELFKEEPER, "AddToSelfkeeper"), text=one(text))


def messages(end=hand_over):
    made = Shortcut("messages")
    made.note(f"Finds the messages of the last {DAYS} days and hands them to Selfkeeper on this iPhone. Nothing is sent anywhere. What is already there counts once.")
    now, then = made.days_ago(DAYS)
    between = {"Property": "date", "Operator": 1003, "Removable": True, "Values": {"Date": one(then), "AnotherDate": one(now)}}
    found = made.add("com.apple.MobileSMS.MessageEntity", "Messages", **action_of(MESSAGES, "MessageEntity"), WFContentItemFilter={
        "Value": {"WFActionParameterFilterPrefix": 1, "WFActionParameterFilterTemplates": [between], "WFContentPredicateBoundedDate": False},
        "WFSerializationType": "WFContentPredicateTableTemplate"})
    end(made, made.each(found, {"date": [part("date"), AS_NUMBER], "chat": [part("conversation"), part("displayName"), AS_TEXT],
                                "from": [part("author"), AS_TEXT], "text": [part("body"), AS_TEXT]}))
    return made


def notes(end=hand_over):
    made = Shortcut("notes")
    made.note("Finds my notes and hands them to Selfkeeper on this iPhone, as text without pictures. Nothing is sent anywhere. What is already there counts once.")
    found = made.add("is.workflow.actions.filter.notes", "Notes")
    end(made, made.each(found, {"date": [part("creationDate", "Creation Date"), AS_NUMBER], "title": [part("name", "Name"), AS_TEXT],
                                "note": [part("content", "Body"), AS_TEXT]}))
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
    ask = argparse.ArgumentParser(description="Make the two shortcuts for Selfkeeper.")
    ask.add_argument("folder")
    ask.add_argument("--unsigned", action="store_true", help="only write them, without signing")
    said = ask.parse_args()
    Path(said.folder).mkdir(parents=True, exist_ok=True)
    for shortcut in (messages(), notes()):
        written = shortcut.save(said.folder)
        print(written if said.unsigned else sign(written))
