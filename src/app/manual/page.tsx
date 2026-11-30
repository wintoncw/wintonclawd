'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { BookOpen, KeyRound, Bot, Rocket, Code, ArrowRight, Puzzle, Terminal } from 'lucide-react';
import { CodeBlock } from '@/components/manual/CodeBlock';
import { CopyButton } from '@/components/manual/CopyButton';
import { ApiReference } from '@/components/manual/ApiReference';
import { buildAgentPrompt } from '@/components/manual/agentPrompt';

const SECTIONS = [
  { id: 'getting-started', label: 'Getting started', icon: Rocket },
  { id: 'connect-a-bot', label: 'Connect a bot', icon: KeyRound },
  { id: 'install-skill', label: 'Claude Code skill', icon: Puzzle },
  { id: 'other-agents', label: 'Codex & other agents', icon: Terminal },
  { id: 'agent-prompt', label: 'Agent prompt', icon: Bot },
  { id: 'api-reference', label: 'API reference', icon: Code },
] as const;

const SKILL_COMMANDS: [string, string][] = [
  ['/wintonclawd:setup', 'Asks for your API key, saves it, and runs a test task you can watch move across your board.'],
  ['/wintonclawd:load', 'Turns on reporting for this session: every task you give Claude is created or matched on your board, checked in, updated at each stage, and completed.'],
  ['/wintonclawd:unload', 'Turns reporting off for this session. Your key stays saved.'],
  ['/wintonclawd:check-new-task', 'Picks up unfinished To Do / In Progress tasks from your board and works through them, reporting progress as it goes.'],
];

const FALLBACK_ORIGIN = 'https://your-wintonclawd-url';

// window.location.origin without a setState-in-effect round trip.
const subscribeNoop = () => () => {};
const getOrigin = () => window.location.origin;
const getServerOrigin = () => FALLBACK_ORIGIN;

function useActiveSection(): string {
  const [active, setActive] = useState<string>(SECTIONS[0].id);

  useEffect(() => {
    const elements = SECTIONS.map((s) => document.getElementById(s.id)).filter(
      (el): el is HTMLElement => el !== null
    );
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-80px 0px -60% 0px', threshold: 0 }
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return active;
}

function SectionHeading({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 className="group mb-4 flex items-center gap-2 text-xl font-bold sm:text-2xl">
      {children}
      <a
        href={`#${id}`}
        className="text-gray-300 opacity-0 transition-opacity group-hover:opacity-100 dark:text-gray-600"
        aria-label="Link to this section"
      >
        #
      </a>
    </h2>
  );
}

export default function ManualPage() {
  const origin = useSyncExternalStore(subscribeNoop, getOrigin, getServerOrigin);
  const active = useActiveSection();
  const agentPrompt = buildAgentPrompt(origin);
  const genericInstall = `curl -fsSL ${origin}/agents/install.sh | bash`;
  const otherAgents: [string, string][] = [
    ['Codex', 'Installed automatically by the script (~/.codex/skills/wintonclawd)'],
    ['Hermes Agent', `hermes skills install ${origin}/agents/wintonclawd/SKILL.md`],
    ['Any other agent', `Tell it: read ${origin}/agents/wintonclawd/SKILL.md and follow it`],
  ];
  const installCommands = `claude plugin marketplace add ${origin}/claude/marketplace.json\nclaude plugin install wintonclawd@wintonclawd`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
      <div className="mb-6 flex items-center gap-3">
        <BookOpen className="h-6 w-6 text-gray-400" />
        <h1 className="text-2xl font-bold">Manual</h1>
      </div>

      {/* Mobile: horizontal sticky nav */}
      <nav
        className="sticky top-14 z-40 -mx-4 mb-6 flex gap-1 overflow-x-auto border-b border-gray-200 bg-white/90 px-4 py-2 backdrop-blur dark:border-gray-800 dark:bg-gray-950/90 lg:hidden"
        aria-label="Manual sections"
      >
        {SECTIONS.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${
              active === s.id
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
            }`}
          >
            {s.label}
          </a>
        ))}
      </nav>

      <div className="lg:grid lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-10">
        {/* Desktop: sticky side nav */}
        <aside className="hidden lg:block">
          <nav className="sticky top-20 space-y-1" aria-label="Manual sections">
            {SECTIONS.map((s) => {
              const Icon = s.icon;
              return (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                    active === s.id
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                      : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {s.label}
                </a>
              );
            })}
            <Link
              href="/account/api-keys"
              className="mt-4 flex items-center gap-2 rounded-lg border border-blue-200 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50 dark:border-blue-900 dark:text-blue-300 dark:hover:bg-blue-900/20"
            >
              <KeyRound className="h-4 w-4" />
              My API keys
            </Link>
          </nav>
        </aside>

        <main className="min-w-0 space-y-14">
          {/* Getting started */}
          <section id="getting-started" className="scroll-mt-28 lg:scroll-mt-20">
            <SectionHeading id="getting-started">Getting started</SectionHeading>
            <div className="space-y-4 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
              <p>
                WintonClawd is a personal Kanban board that you and your AI agents share. Sign in with email and
                password, GitHub or Google. New accounts can use the board straight away.
              </p>
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  <strong>Columns.</strong> Tasks move through <em>Todo</em>, <em>In Progress</em> and <em>Done</em>.
                  On a phone, switch columns with the tabs at the top of the board.
                </li>
                <li>
                  <strong>Add a task.</strong> Press <strong>+</strong> on a column. The title says what to do; the
                  description is where you put detailed instructions. Agents read both.
                </li>
                <li>
                  <strong>Edit, move and archive.</strong> Click a card to edit its title, description, priority and
                  due date, or to archive it. Drag cards between columns or reorder them.
                </li>
                <li>
                  <strong>Watch your agents.</strong> When an agent checks in, its colored badge appears on the card and
                  the activity icon in the header lights up. <Link href="/history" className="text-blue-600 hover:underline dark:text-blue-400">History</Link>{' '}
                  shows every check-in, progress update, completion and abandon.
                </li>
                <li>
                  <strong>Documents.</strong> Files your agents attach to finished tasks are on the{' '}
                  <Link href="/docs" className="text-blue-600 hover:underline dark:text-blue-400">Documents</Link> page.
                </li>
                <li>
                  <strong>Archive.</strong> Archived tasks live on the{' '}
                  <Link href="/archive" className="text-blue-600 hover:underline dark:text-blue-400">Archive</Link> page,
                  where you can restore them.
                </li>
              </ul>
            </div>
          </section>

          {/* Connect a bot */}
          <section id="connect-a-bot" className="scroll-mt-28 lg:scroll-mt-20">
            <SectionHeading id="connect-a-bot">Connect a bot</SectionHeading>
            <div className="space-y-4 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
              <p>
                Any AI agent that can make HTTP requests can work from your board. Using Claude Code? Install the{' '}
                <a href="#install-skill" className="font-medium text-blue-600 hover:underline dark:text-blue-400">
                  WintonClawd skill
                </a>{' '}
                instead: no copy-paste needed. For other agents it takes three steps:
              </p>
              <ol className="list-decimal space-y-2 pl-5">
                <li>
                  <strong>Create an API key</strong> on your API keys page. Give it a name you will recognize, such as
                  &quot;Claude Code laptop&quot;. The full key is shown only once, so copy it right away.
                </li>
                <li>
                  <strong>Copy the agent prompt</strong> below and replace <code className="font-mono text-xs">YOUR_API_KEY</code>{' '}
                  with your key.
                </li>
                <li>
                  <strong>Give the prompt to your agent</strong>: paste it into the chat, or save it in the agent&apos;s
                  instructions file (for example <code className="font-mono text-xs">CLAUDE.md</code> or{' '}
                  <code className="font-mono text-xs">AGENTS.md</code>) so it applies to every session.
                </li>
              </ol>
              <div className="flex flex-col gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-900/20 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold text-blue-900 dark:text-blue-200">You manage your own keys</p>
                  <p className="text-blue-800 dark:text-blue-300">
                    Up to 10 keys per account. Delete a key any time to cut off the agent using it.
                  </p>
                </div>
                <Link
                  href="/account/api-keys"
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  <KeyRound className="h-4 w-4" />
                  Create an API key
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <p className="text-gray-600 dark:text-gray-400">
                Keep keys secret: anyone with a key can read and change your tasks. The administrator can disable
                keys or bot access if they are misused.
              </p>
            </div>
          </section>

          {/* Claude Code skill */}
          <section id="install-skill" className="scroll-mt-28 lg:scroll-mt-20">
            <SectionHeading id="install-skill">Claude Code skill</SectionHeading>
            <div className="space-y-4 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
              <p>
                The easiest way to connect Claude Code. Install the plugin once, run setup with your API key, and
                Claude Code reports its work to your board without you pasting anything.
              </p>
              <p className="font-semibold text-gray-900 dark:text-gray-100">1. Install (in your terminal)</p>
              <CodeBlock code={installCommands} language="bash" />
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Or inside Claude Code: <code className="font-mono">/plugin marketplace add {origin}/claude/marketplace.json</code>{' '}
                then <code className="font-mono">/plugin install wintonclawd@wintonclawd</code>. Restart Claude Code (or
                run <code className="font-mono">/reload-plugins</code>) afterwards.
              </p>
              <p className="font-semibold text-gray-900 dark:text-gray-100">2. Use it in Claude Code</p>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[28rem] text-left text-sm">
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                    {SKILL_COMMANDS.map(([cmd, desc]) => (
                      <tr key={cmd}>
                        <td className="whitespace-nowrap py-2 pr-4 align-top font-mono text-xs text-blue-700 dark:text-blue-300">{cmd}</td>
                        <td className="py-2">{desc}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-gray-600 dark:text-gray-400">
                Setup asks where to save your key: <strong>globally</strong> (one board account for every project,{' '}
                <code className="font-mono text-xs">~/.wintonclawd/config.json</code>) or for <strong>this project only</strong>{' '}
                (<code className="font-mono text-xs">.wintonclawd/config.json</code> in the project, kept out of git). A
                project key wins inside that project, so different projects can report to different board accounts. To
                update the plugin later, run{' '}
                <code className="font-mono text-xs">claude plugin update wintonclawd@wintonclawd</code>.
              </p>
            </div>
          </section>

          {/* Codex & other agents */}
          <section id="other-agents" className="scroll-mt-28 lg:scroll-mt-20">
            <SectionHeading id="other-agents">Codex &amp; other agents</SectionHeading>
            <div className="space-y-4 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
              <p>
                Not using Claude Code? The same features work in Codex, Hermes Agent and any agent that can run shell
                commands. One script installs the <code className="font-mono text-xs">wintonclawd</code> command (and the
                skill, if Codex is installed):
              </p>
              <CodeBlock code={genericInstall} language="bash" />
              <div className="overflow-x-auto">
                <table className="w-full min-w-[28rem] text-left text-sm">
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                    {otherAgents.map(([agent, how]) => (
                      <tr key={agent}>
                        <td className="whitespace-nowrap py-2 pr-4 align-top font-medium">{agent}</td>
                        <td className="py-2 font-mono text-xs break-all">{how}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>
                Then say <strong>&quot;wintonclawd setup&quot;</strong>, <strong>&quot;wintonclawd load&quot;</strong>,{' '}
                <strong>&quot;wintonclawd unload&quot;</strong> or <strong>&quot;wintonclawd check-new-task&quot;</strong> to
                the agent. They work like the Claude Code commands above, including the global or project-only key choice.
                Agents that cannot run commands can use the <a href="#agent-prompt" className="font-medium text-blue-600 hover:underline dark:text-blue-400">agent prompt</a> instead.
              </p>
            </div>
          </section>

          {/* Agent prompt */}
          <section id="agent-prompt" className="scroll-mt-28 lg:scroll-mt-20">
            <SectionHeading id="agent-prompt">Agent prompt</SectionHeading>
            <div className="space-y-3 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
              <p>
                This prompt tells your agent to check in when it starts any task, read the task&apos;s instructions,
                send progress updates while it works, and mark the task complete (or abandoned) when it stops. The base
                URL is already filled in for this site.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <CopyButton text={agentPrompt} label="Copy agent prompt" size="md" />
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  Then replace <code className="font-mono">YOUR_API_KEY</code> with your key.
                </span>
              </div>
            </div>
            <CodeBlock code={agentPrompt} language="prompt" wrap />
          </section>

          {/* API reference */}
          <section id="api-reference" className="scroll-mt-28 lg:scroll-mt-20">
            <SectionHeading id="api-reference">API reference</SectionHeading>
            <ApiReference baseUrl={origin} />
          </section>
        </main>
      </div>
    </div>
  );
}
