# python3 shortcut.py OUTPUT NAME FORK BRANCHES < form: writes the unsigned shortcut for one app. build.mjs runs it.
# It asks for the username, and for the branch if BRANCHES (comma-separated) has more than one, looks for the build script on GitHub (Apple's page can't), then opens the form with the answer.
import plistlib, sys, uuid
actions, SLOT = [], '\ufffc'
output, app, fork, choices = sys.argv[1:]
choices = choices.split(',')
def add(kind, name=None, **parameters):
    ident = str(uuid.uuid4()).upper()
    actions.append({'WFWorkflowActionIdentifier': 'is.workflow.actions.' + kind, 'WFWorkflowActionParameters': {'UUID': ident, **parameters}})
    return {'OutputUUID': ident, 'OutputName': name, 'Type': 'ActionOutput'}
def text(string, *values):  # each %s becomes a value from an earlier action
    parts = string.split('%s') if values else [string]
    out, ranges = parts[0], {}
    for value, part in zip(values, parts[1:]):
        ranges['{%d, 1}' % (len(out.encode('utf-16-le')) // 2)] = value
        out += SLOT + part
    return {'Value': {'string': out, 'attachmentsByRange': ranges}, 'WFSerializationType': 'WFTextTokenString'}
# Shortcuts asks for the name once, when the shortcut is added, and saves it in this first action. If it was left empty, ask every time.
saved = add('gettext', 'Text', WFTextActionText='')
QUESTION = {'ActionIndex': 0, 'Category': 'Parameter', 'ParameterKey': 'WFTextActionText', 'DefaultValue': '', 'Text': 'Your GitHub username'}
typed = add('text.match', 'Matches', text=text('%s', saved), WFMatchTextPattern=r'[\w.-][\w./-]*')
group = str(uuid.uuid4()).upper()
add('conditional', GroupingIdentifier=group, WFControlFlowMode=0, WFCondition=100,  # 100: has any value
    WFInput={'Type': 'Variable', 'Variable': {'Value': typed, 'WFSerializationType': 'WFTextTokenAttachment'}})
add('gettext', 'Text', WFTextActionText=text('%s', typed))
add('conditional', GroupingIdentifier=group, WFControlFlowMode=1)
add('ask', 'Ask for Input', WFAskActionPrompt='Your GitHub username', WFInputType='Text')
answer = add('conditional', 'If Result', GroupingIdentifier=group, WFControlFlowMode=2)
# Keep only characters a GitHub name can have. This also keeps the answer safe inside the script below.
name = add('text.replace', 'Updated Text', WFInput=text('%s', answer), WFReplaceTextFind=r'[^\w./-]', WFReplaceTextReplace='', WFReplaceTextRegularExpression=True)
if len(choices) == 1: branch = add('gettext', 'Text', WFTextActionText=choices[0])
else:
    branches = add('list', 'List', WFItems=choices)  # chosen, not typed: the keyboard would capitalise it. The form takes any other branch.
    branch = add('choosefromlist', 'Chosen Item', WFInput={'Value': branches, 'WFSerializationType': 'WFTextTokenAttachment'},
        WFChooseFromListActionPrompt=f'Which {app} do you want to build? main is the released version, dev is the development version.')
header = {'WFItemType': 0, 'WFKey': text('Accept'), 'WFValue': text('application/vnd.github.raw+json')}
page = add('downloadurl', 'Contents of URL', WFURL=text('https://api.github.com/repos/%s/' + fork + '/contents/ci_scripts/ci_post_clone.sh?ref=%s', name, branch),
    ShowHeaders=True, WFHTTPMethod='GET', WFHTTPHeaders={'Value': {'WFDictionaryFieldValueItems': [header]}, 'WFSerializationType': 'WFDictionaryFieldValue'})
found = add('text.match', 'Matches', text=text('%s', page), WFMatchTextPattern='#!/bin/sh|LOOP_AUTO_UPDATE|Not Found')  # all the form gets to see of the script
start = text('const SHORTCUT = { name: `%s`, branch: `%s`, script: `%s` };\n', name, branch, found)
start['Value']['string'] += sys.stdin.read() + '\ncompletion();'  # completion() tells Shortcuts the script is done; the form stays on the page
add('runjavascriptonwebpage', WFJavaScript=start, WFInput={'Value': {'Type': 'ExtensionInput'}, 'WFSerializationType': 'WFTextTokenAttachment'})
plistlib.dump({'WFWorkflowMinimumClientVersion': 900, 'WFWorkflowMinimumClientVersionString': '900', 'WFWorkflowClientVersion': '2600.0',
    'WFWorkflowIcon': {'WFWorkflowIconStartColor': 463140863, 'WFWorkflowIconGlyphNumber': 59511}, 'WFWorkflowTypes': ['ActionExtension'],
    'WFWorkflowInputContentItemClasses': ['WFSafariWebPageContentItem'], 'WFWorkflowOutputContentItemClasses': [], 'WFWorkflowImportQuestions': [QUESTION],
    'WFWorkflowHasShortcutInputVariables': True, 'WFWorkflowActions': actions}, open(output, 'wb'), fmt=plistlib.FMT_BINARY)
