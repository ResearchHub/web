import type { ComponentType, ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { buttonVariants } from '@/components/ui/Button';
import { MCP_SERVER_URL } from '@/config/constants';
import { cn } from '@/utils/styles';
import { CopyBlock } from './CopyBlock';

/** The name agents list the server under. */
const SERVER_NAME = 'researchhub';

const TEXT = 'text-sm text-gray-700';

interface AgentClient {
  id: string;
  label: string;
  /** How the setup heading names the client, if not by its label. */
  name?: string;
  Setup: ComponentType;
}

function ActionLink({ href, children }: { readonly href: string; readonly children: ReactNode }) {
  // App links such as cursor:// hand off to the app, so only web links get a new tab.
  const isWeb = href.startsWith('https://');
  return (
    <a
      href={href}
      {...(isWeb && { target: '_blank', rel: 'noopener noreferrer' })}
      className={cn(buttonVariants(), 'gap-2 font-semibold')}
    >
      {children}
      <ExternalLink className="h-4 w-4" />
    </a>
  );
}

function Steps({ children }: { readonly children: ReactNode }) {
  return (
    <ol className={cn('list-decimal space-y-2 pl-5 marker:text-gray-400', TEXT)}>{children}</ol>
  );
}

/** A label in the client's interface, such as a menu or button. */
function UiLabel({ children }: { readonly children: ReactNode }) {
  return <span className="font-medium text-gray-900">{children}</span>;
}

function Code({ children }: { readonly children: ReactNode }) {
  return (
    <code className="rounded bg-gray-100 px-1 py-0.5 font-mono text-[13px] text-gray-800">
      {children}
    </code>
  );
}

function Note({ children }: { readonly children: ReactNode }) {
  return <p className="text-sm text-gray-500">{children}</p>;
}

const json = (value: object) => JSON.stringify(value, null, 2);

const CURSOR_INSTALL_URL = `cursor://anysphere.cursor-deeplink/mcp/install?name=${SERVER_NAME}&config=${encodeURIComponent(
  btoa(JSON.stringify({ url: MCP_SERVER_URL }))
)}`;

const VS_CODE_INSTALL_URL = `https://vscode.dev/redirect/mcp/install?name=${SERVER_NAME}&config=${encodeURIComponent(
  JSON.stringify({ type: 'http', url: MCP_SERVER_URL })
)}`;

function ClaudeSetup() {
  return (
    <>
      <ActionLink href="https://claude.ai/">Open Claude</ActionLink>
      <Steps>
        <li>
          Open <UiLabel>Settings › Plugins</UiLabel> and select <UiLabel>Browse plugins</UiLabel>.
        </li>
        <li>
          Search for <UiLabel>ResearchHub</UiLabel> and select <UiLabel>Connect</UiLabel>.
        </li>
      </Steps>
      <Note>
        On Team and Enterprise plans, an Owner may need to allow ResearchHub for your organization
        first.
      </Note>
    </>
  );
}

function ChatGptSetup() {
  return (
    <>
      <ActionLink href="https://chatgpt.com/plugins">Open ChatGPT plugins</ActionLink>
      <Steps>
        <li>
          Select <UiLabel>+ › Add custom MCP server</UiLabel>.
        </li>
        <li>
          Enter <UiLabel>ResearchHub</UiLabel> as the name and this as the{' '}
          <UiLabel>Server URL</UiLabel>:
          <CopyBlock value={MCP_SERVER_URL} className="mt-2" />
        </li>
        <li>
          Under authentication, choose <UiLabel>OAuth or no authentication</UiLabel>.
        </li>
        <li>
          Review the warning, select <UiLabel>I understand and want to continue</UiLabel>, then{' '}
          <UiLabel>Create as a plugin</UiLabel>.
        </li>
        <li>
          In a chat, type <Code>@</Code> and select <UiLabel>ResearchHub</UiLabel>.
        </li>
      </Steps>
      <Note>
        Custom MCP servers work on ChatGPT on the web for Business, Enterprise and Edu workspaces.
        In Business workspaces, only admins and owners can add them.
      </Note>
    </>
  );
}

function ClaudeCodeSetup() {
  return (
    <>
      <p className={TEXT}>Run this in your terminal:</p>
      <CopyBlock
        value={`claude mcp add --transport http --scope user ${SERVER_NAME} ${MCP_SERVER_URL}`}
      />
      <p className={TEXT}>
        To sign in, run <Code>/mcp</Code> in Claude Code and select <UiLabel>{SERVER_NAME}</UiLabel>
        .
      </p>
      <Note>
        Already connected ResearchHub in Claude? Claude Code has it too when you sign in with the
        same account.
      </Note>
    </>
  );
}

function CodexSetup() {
  return (
    <>
      <p className={TEXT}>Run these in your terminal, then start a new session:</p>
      <CopyBlock
        value={`codex mcp add ${SERVER_NAME} --url ${MCP_SERVER_URL}\ncodex mcp login ${SERVER_NAME}`}
      />
      <Note>
        Codex doesn’t ask you to sign in when a tool needs your account, so the second command signs
        you in up front.
      </Note>
    </>
  );
}

function CursorSetup() {
  return (
    <>
      <ActionLink href={CURSOR_INSTALL_URL}>Add to Cursor</ActionLink>
      <p className={TEXT}>
        Or add it to <Code>~/.cursor/mcp.json</Code>:
      </p>
      <CopyBlock value={json({ mcpServers: { [SERVER_NAME]: { url: MCP_SERVER_URL } } })} />
    </>
  );
}

function VsCodeSetup() {
  return (
    <>
      <ActionLink href={VS_CODE_INSTALL_URL}>Add to VS Code</ActionLink>
      <p className={TEXT}>
        Or add it to <Code>.vscode/mcp.json</Code> in your workspace:
      </p>
      <CopyBlock
        value={json({ servers: { [SERVER_NAME]: { type: 'http', url: MCP_SERVER_URL } } })}
      />
    </>
  );
}

function OtherSetup() {
  return (
    <>
      <p className={TEXT}>
        Add ResearchHub as a remote MCP server. It uses Streamable HTTP and signs in with OAuth.
      </p>
      <CopyBlock value={MCP_SERVER_URL} />
    </>
  );
}

export const AGENT_CLIENTS: AgentClient[] = [
  { id: 'claude', label: 'Claude', Setup: ClaudeSetup },
  { id: 'chatgpt', label: 'ChatGPT', Setup: ChatGptSetup },
  { id: 'claude-code', label: 'Claude Code', Setup: ClaudeCodeSetup },
  { id: 'codex', label: 'Codex', Setup: CodexSetup },
  { id: 'cursor', label: 'Cursor', Setup: CursorSetup },
  { id: 'vscode', label: 'VS Code', Setup: VsCodeSetup },
  { id: 'other', label: 'Other', name: 'your agent', Setup: OtherSetup },
];
