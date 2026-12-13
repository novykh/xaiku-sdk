import json
import os
import re
import subprocess
import tempfile

from behave import given, when, then

REPO_ROOT = os.path.abspath(
    os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..')
)
PLUGIN_DIR = os.path.join(REPO_ROOT, 'packages', 'agent-plugin')
SKILLS_DIR = os.path.join(PLUGIN_DIR, 'skills')
BUILD_SCRIPT = os.path.join(PLUGIN_DIR, 'scripts', 'build-packages.js')

_build_cache = {}


def read_guide(name):
    with open(os.path.join(SKILLS_DIR, name, 'SKILL.md'), encoding='utf-8') as f:
        return f.read()


def all_guides():
    names = sorted(
        d for d in os.listdir(SKILLS_DIR)
        if os.path.isfile(os.path.join(SKILLS_DIR, d, 'SKILL.md'))
    )
    return {name: read_guide(name) for name in names}


def build_once():
    if 'out' not in _build_cache:
        script = (
            "const {buildPackages}=require(process.argv[1]);"
            "console.log(JSON.stringify(buildPackages({outDir:process.argv[2]})))"
        )
        out = tempfile.mkdtemp(prefix='xaiku-behave-')
        done = subprocess.run(
            ['node', '-e', script, BUILD_SCRIPT, out],
            check=True, capture_output=True, text=True, cwd=REPO_ROOT,
        )
        _build_cache['out'] = out
        _build_cache['result'] = json.loads(done.stdout)
    return _build_cache['result']


def files_under(folder):
    for base, _dirs, names in os.walk(folder):
        for name in names:
            yield os.path.join(base, name)


def folder_entries(folder):
    for base, dirs, names in os.walk(folder):
        for name in dirs + names:
            yield os.path.relpath(os.path.join(base, name), folder)


def load_json(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


# Signing in from any assistant

@given('the marketer is not signed in to xaiku')
def step_not_signed_in(context):
    context.guide = read_guide('connecting-to-xaiku')
    assert context.guide.strip(), 'the sign-in guide is empty'


@when('the assistant gets the marketer signed in')
def step_signs_in(context):
    context.sign_in_steps = context.guide.split('## What to do', 1)[1].split('##', 1)[0]
    assert context.sign_in_steps.strip(), 'the sign-in guide has no steps'


@then('the marketer is told a sign-in window will open')
def step_told_window(context):
    assert 'a sign-in window will open' in context.sign_in_steps


@then('no particular assistant is named')
def step_no_assistant_named(context):
    for name, text in all_guides().items():
        for banned in (r'claude code', r'/mcp\b', r'\bterminal\b', r'\bclerk\b'):
            assert not re.search(banned, text, re.IGNORECASE), f'{name} names a single assistant'


# Coaching installed but xaiku not connected

@given('the marketer has the coaching but has not connected xaiku')
def step_not_connected(context):
    context.guide = read_guide('connecting-to-xaiku')
    assert '## No xaiku tools at all' in context.guide


@when('the marketer asks for help testing a headline')
def step_asks_headline(context):
    context.not_connected_rule = context.guide.split('## No xaiku tools at all', 1)[1].split('##', 1)[0]
    assert context.not_connected_rule.strip()


@then('the marketer is told to connect xaiku first')
def step_told_connect(context):
    assert 'press Connect' in context.not_connected_rule
    assert "under the app's connectors" in context.not_connected_rule


@then('no copy or numbers are made up in the meantime')
def step_nothing_invented(context):
    assert 'Do not write variants or quote numbers' in context.not_connected_rule


# Hitting a plan limit

@given('the marketer has reached the limit of their plan')
def step_plan_limit(context):
    context.guide = read_guide('using-xaiku')
    rows = [line for line in context.guide.splitlines() if 'plan includes' in line]
    assert rows, 'the guide has no plan-limit rule'
    context.limit_rule = rows[0]


@when('the assistant explains what happened')
def step_explains_limit(context):
    assert context.limit_rule.strip()


@then('the limit is explained in plain words')
def step_limit_plain(context):
    assert 'Tell the user plainly what the limit is' in context.limit_rule


@then('archiving a test the marketer names is offered')
def step_offers_archive(context):
    assert 'offer to archive an experiment the user names' in context.limit_rule


@then('the marketer is not pushed to upgrade')
def step_no_upgrade_push(context):
    assert 'Never urge an upgrade' in context.limit_rule
    assert 'never link to a checkout' in context.limit_rule
    for name, text in all_guides().items():
        assert 'upgrade in the dashboard' not in text.lower(), f'{name} pushes an upgrade'


# Website copy with no developer skills

@given('the marketer wants to test copy on their website but cannot change the website')
def step_no_code_access(context):
    context.guide = read_guide('integrating-the-sdk')
    assert "cannot open or edit the site's code" in context.guide


@when('the assistant helps with the setup')
def step_helps_setup(context):
    context.handoff = context.guide.split('## Developer handoff', 1)[1].split('\n## ', 1)[0]
    assert context.handoff.strip()


@then('the marketer gets one message to forward to a developer')
def step_forward_message(context):
    assert 'Write one message the user can forward' in context.handoff
    assert 'xaiku_get_sdk_snippet' in context.handoff


@then('the marketer is never asked to run anything')
def step_never_asked_to_run(context):
    assert 'Never ask the marketer to run a command or open a browser console.' in context.handoff


# First message in a chat app

@given('the marketer mentions xaiku for the first time in a chat app')
def step_opens_chat(context):
    context.guide = read_guide('using-xaiku')
    assert '## First message' in context.guide


@when('the assistant greets the marketer')
def step_greets(context):
    context.first_message = context.guide.split('## First message', 1)[1].split('\n## ', 1)[0]
    assert context.first_message.strip()


@then('the assistant does not claim xaiku is connected before xaiku has answered')
def step_no_early_claim(context):
    assert 'Do not say xaiku is connected until a xaiku tool has answered' in context.first_message
    assert 'xaiku is installed.' in context.first_message


# The two packages

@given('the package for the Claude app is built')
def step_claude_built(context):
    context.package = build_once()['claudeDir']
    assert os.path.isdir(context.package)


@given('the package for ChatGPT is built')
def step_chatgpt_built(context):
    context.package = build_once()['chatgptDir']
    assert os.path.isdir(context.package)


@when('the marketer looks at what is inside')
def step_looks_inside(context):
    context.entries = list(folder_entries(context.package))
    assert context.entries


@then('all 15 guides are included')
def step_fifteen_guides(context):
    source = all_guides()
    assert len(source) == 15, f'expected 15 source guides, found {len(source)}'
    for name, text in source.items():
        path = os.path.join(context.package, 'skills', name, 'SKILL.md')
        with open(path, encoding='utf-8') as f:
            assert f.read() == text, f'{name} differs from the source guide'


@then('the xaiku connection is included')
def step_connection_included(context):
    claude_file = os.path.join(context.package, '.mcp.json')
    chatgpt_file = os.path.join(context.package, 'mcp.json')
    path = claude_file if os.path.exists(claude_file) else chatgpt_file
    server = load_json(path)['mcpServers']['xaiku']
    assert server['url'] == 'https://mcp.xaiku.com'


@then('nothing that only works in a coding tool is included')
def step_no_coding_tool_parts(context):
    hooks = [e for e in context.entries if 'hooks' in e.split(os.sep)]
    assert hooks == [], f'unexpected coding-tool parts: {hooks}'
    with open(os.path.join(context.package, 'README.md'), encoding='utf-8') as f:
        readme = f.read()
    assert not re.search(r'```|terminal|pnpm|claude plugin|/mcp', readme, re.I), 'the package notes ask for commands'


@then("sign-in goes through xaiku's own sign-in page")
def step_own_sign_in(context):
    auth = load_json(os.path.join(context.package, 'mcp.json'))['mcpServers']['xaiku'][
        'extensions']['com.openai']['auth']
    assert auth['type'] == 'oauth'
    assert auth['authorizationUrl'] == 'https://clerk.xaiku.com/oauth/authorize'
    assert auth['client'] == {'mode': 'cimd'}


@then('no secrets are included')
def step_no_secrets(context):
    for path in files_under(context.package):
        with open(path, encoding='utf-8', errors='ignore') as f:
            text = f.read()
        assert not re.search(r'secret|token=|sk_|pk_live', text), f'possible secret in {path}'


@then('the marketer is told once that a bigger plan allows more')
def step_bigger_plan_allows_more(context):
    assert 'say that a bigger plan allows more' in context.limit_rule
    assert 'Say it once.' in context.limit_rule


# Asking for something a bigger plan includes

@given('the marketer asks for a result detail that their plan leaves out')
def step_asks_left_out_detail(context):
    context.results_guide = read_guide('reading-results')


@when('the assistant answers')
def step_assistant_answers(context):
    lines = [l for l in context.results_guide.splitlines() if '`notIncluded` would answer' in l]
    assert len(lines) == 1, 'the rule for a left-out detail is missing'
    context.left_out_rule = lines[0]


@then('the marketer is told the detail is not in their plan')
def step_told_not_in_plan(context):
    assert 'say it is not in their plan' in context.left_out_rule


@then('the marketer is told which plan includes it')
def step_told_which_plan(context):
    assert 'name the plan in `availableFrom` that includes it' in context.left_out_rule


@then('no link is given and nothing is urged')
def step_no_link_no_urging(context):
    assert 'No link, no urging.' in context.left_out_rule
    assert not re.search(r'https?://', context.left_out_rule)
