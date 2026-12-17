import { css, customElement, html, nothing, repeat, state } from '@umbraco-cms/backoffice/external/lit';
import { UmbLitElement } from '@umbraco-cms/backoffice/lit-element';
import { UmbContextToken } from '@umbraco-cms/backoffice/context-api';
import type { Observable } from '@umbraco-cms/backoffice/external/rxjs';

type LogLevel = 'Verbose' | 'Debug' | 'Information' | 'Warning' | 'Error' | 'Fatal';
type LogMessage = {
	timestamp: string;
	level: LogLevel;
	messageTemplate?: string | null;
	renderedMessage?: string | null;
	properties: Array<{ name: string; value?: string | null }>;
	exception?: string | null;
};

/** The parts of core's log viewer workspace context this view uses. */
interface LogViewerContext {
	getHostElement(): Element;
	logs: Observable<Array<LogMessage> | undefined>;
	logsTotal: Observable<number | undefined>;
	isLoadingLogs: Observable<boolean | null>;
	logLevelsFilter: Observable<Array<LogLevel>>;
	filterExpression: Observable<string>;
	sortingDirection: Observable<string>;
	currentPage: number;
	getLogs(): Promise<void>;
	setCurrentPage(page: number): void;
	setFilterExpression(query: string): void;
	setLogLevelsFilter(levels: Array<LogLevel>): void;
	toggleSortOrder(): void;
}

/** Core's log viewer workspace context. Its token isn't exported, but tokens match by alias. */
const UMB_LOG_VIEWER_CONTEXT = new UmbContextToken<LogViewerContext>('UmbLogViewerWorkspaceContext');

const LEVELS: Array<LogLevel> = ['Fatal', 'Error', 'Warning', 'Information', 'Debug', 'Verbose'];
const PAGE_SIZE = 100; // core's page size for log messages

const LEVEL_COLOR: Record<LogLevel, string> = {
	Fatal: 'danger',
	Error: 'danger',
	Warning: 'warning',
	Information: 'positive',
	Debug: 'default',
	Verbose: 'default',
};

/**
 * Log Viewer > Search for phones: the same workspace context as core's table (filters, paging and
 * sorting are shared, and stay in the URL), shown as a list of cards. Tap a card for its exception
 * and properties.
 */
@customElement('umb-micro-log-search-view')
export class UmbMicroLogSearchViewElement extends UmbLitElement {
	@state() private _logs: Array<LogMessage> = [];
	@state() private _total = 0;
	@state() private _loading = false;
	@state() private _levels: Array<LogLevel> = [];
	@state() private _filter = '';
	@state() private _descending = true;
	@state() private _page = 1;
	@state() private _open = new Set<number>();

	#context?: LogViewerContext;

	constructor() {
		super();
		this.consumeContext(UMB_LOG_VIEWER_CONTEXT, (context) => {
			this.#context = context;
			if (!context) return;
			this.observe(context.logs, (logs) => {
				this._logs = logs ?? [];
				this._open = new Set();
			});
			this.observe(context.logsTotal, (total) => (this._total = total ?? 0));
			this.observe(context.isLoadingLogs, (loading) => (this._loading = !!loading));
			this.observe(context.logLevelsFilter, (levels) => (this._levels = levels ?? []));
			this.observe(context.filterExpression, (filter) => (this._filter = filter ?? ''));
			this.observe(context.sortingDirection, (direction) => (this._descending = direction !== 'Ascending'));
			this._page = context.currentPage ?? 1;
			context.getLogs();
		});
	}

	#reload(page = 1) {
		if (!this.#context) return;
		this._page = page;
		this.#context.setCurrentPage(page);
		this.#context.getLogs();
	}

	#toggleLevel(level: LogLevel) {
		const levels = this._levels.includes(level) ? this._levels.filter((l) => l !== level) : [...this._levels, level];
		this.#context?.setLogLevelsFilter(levels);
		this.#reload();
	}

	#search(e: Event) {
		e.preventDefault();
		const input = this.shadowRoot?.querySelector<HTMLInputElement>('#query');
		this.#context?.setFilterExpression(input?.value ?? '');
		this.#reload();
	}

	#toggleSort() {
		this.#context?.toggleSortOrder();
		this.#reload();
	}

	#toggleOpen(index: number) {
		const open = new Set(this._open);
		if (open.has(index)) open.delete(index);
		else open.add(index);
		this._open = open;
	}

	override render() {
		const pages = Math.max(1, Math.ceil(this._total / PAGE_SIZE));
		return html`
			<form id="search" @submit=${this.#search}>
				<uui-icon name="icon-search"></uui-icon>
				<input
					id="query"
					type="search"
					enterkeyhint="search"
					placeholder="Search logs"
					.value=${this._filter} />
			</form>
			<div id="levels" role="group" aria-label="Log levels">
				${LEVELS.map(
					(level) => html`<button
						type="button"
						class="chip"
						data-level=${level}
						aria-pressed=${this._levels.includes(level) ? 'true' : 'false'}
						@click=${() => this.#toggleLevel(level)}>
						${level}
					</button>`,
				)}
			</div>
			<div id="summary">
				<span>${this._loading ? 'Loading…' : `${this.localize.number(this._total)} entries`}</span>
				<button type="button" class="link" @click=${this.#toggleSort}>
					${this._descending ? 'Newest first' : 'Oldest first'}
					<uui-icon name=${this._descending ? 'icon-arrow-down' : 'icon-arrow-up'}></uui-icon>
				</button>
			</div>
			${this._loading && this._logs.length === 0 ? html`<uui-loader-bar></uui-loader-bar>` : nothing}
			<ol id="logs">
				${repeat(
					this._logs,
					(log, i) => `${log.timestamp}-${i}`,
					(log, i) => this.#renderLog(log, i),
				)}
			</ol>
			${!this._loading && this._logs.length === 0 ? html`<p id="empty">No log entries match.</p>` : nothing}
			${pages > 1
				? html`<div id="pager">
						<uui-button
							look="outline"
							compact
							label="Previous page"
							?disabled=${this._page <= 1}
							@click=${() => this.#reload(this._page - 1)}>
							<uui-icon name="icon-navigation-left"></uui-icon>
						</uui-button>
						<span>Page ${this._page} of ${pages}</span>
						<uui-button
							look="outline"
							compact
							label="Next page"
							?disabled=${this._page >= pages}
							@click=${() => this.#reload(this._page + 1)}>
							<uui-icon name="icon-navigation-right"></uui-icon>
						</uui-button>
					</div>`
				: nothing}
		`;
	}

	#renderLog(log: LogMessage, index: number) {
		const open = this._open.has(index);
		const when = new Date(log.timestamp);
		return html`<li class="log" data-level=${log.level}>
			<button type="button" class="summary" aria-expanded=${open ? 'true' : 'false'} @click=${() => this.#toggleOpen(index)}>
				<span class="meta">
					<uui-tag look="primary" color=${LEVEL_COLOR[log.level] ?? 'default'}>${log.level}</uui-tag>
					<time datetime=${log.timestamp}>${this.localize.date(when, { dateStyle: 'short', timeStyle: 'medium' })}</time>
					${log.exception ? html`<uui-icon class="exception" name="icon-alert" title="Has an exception"></uui-icon>` : nothing}
				</span>
				<span class="message">${log.renderedMessage ?? log.messageTemplate ?? ''}</span>
			</button>
			${open
				? html`<div class="details">
						${log.exception ? html`<pre class="exception-text">${log.exception}</pre>` : nothing}
						<dl>
							${log.properties.map(
								(p) => html`<div><dt>${p.name}</dt><dd>${p.value ?? ''}</dd></div>`,
							)}
						</dl>
					</div>`
				: nothing}
		</li>`;
	}

	static override styles = css`
		:host {
			display: block;
			padding: var(--uui-size-space-4);
		}

		#search {
			display: flex;
			align-items: center;
			gap: var(--uui-size-space-3);
			padding: 0 var(--uui-size-space-4);
			height: 44px;
			background: var(--uui-color-surface);
			border: 1px solid var(--uui-color-border);
			border-radius: var(--uui-border-radius, 3px);
		}
		#search input {
			flex: 1 1 auto;
			min-width: 0;
			border: 0;
			outline: 0;
			background: none;
			font: inherit;
			font-size: 16px; /* 16px stops iOS zooming in on focus */
			color: var(--uui-color-text);
		}

		#levels {
			display: flex;
			gap: var(--uui-size-space-2);
			margin: var(--uui-size-space-3) calc(-1 * var(--uui-size-space-4)) 0;
			padding: 0 var(--uui-size-space-4);
			overflow-x: auto;
			scrollbar-width: none;
		}
		#levels::-webkit-scrollbar {
			display: none;
		}
		.chip {
			flex: 0 0 auto;
			height: 32px;
			padding: 0 var(--uui-size-space-4);
			border: 1px solid var(--uui-color-border-emphasis, #a1a1a1);
			border-radius: 16px;
			background: var(--uui-color-surface);
			color: var(--uui-color-text);
			font: inherit;
			font-weight: 700;
			cursor: pointer;
		}
		.chip[aria-pressed='true'] {
			background: var(--uui-color-selected, #3544b1);
			border-color: var(--uui-color-selected, #3544b1);
			color: var(--uui-color-selected-contrast, #fff);
		}

		#summary {
			display: flex;
			align-items: center;
			justify-content: space-between;
			margin: var(--uui-size-space-4) 0 var(--uui-size-space-2);
			color: var(--uui-color-text-alt);
		}
		.link {
			display: inline-flex;
			align-items: center;
			gap: var(--uui-size-space-1);
			border: 0;
			background: none;
			color: var(--uui-color-interactive);
			font: inherit;
			font-weight: 700;
			cursor: pointer;
			padding: var(--uui-size-space-2) 0;
		}

		#logs {
			list-style: none;
			margin: 0;
			padding: 0;
			display: flex;
			flex-direction: column;
			gap: var(--uui-size-space-2);
		}
		.log {
			background: var(--uui-color-surface);
			border: 1px solid var(--uui-color-border);
			border-left: 4px solid var(--uui-color-border);
			border-radius: var(--uui-border-radius, 3px);
		}
		.log[data-level='Fatal'],
		.log[data-level='Error'] {
			border-left-color: var(--uui-color-danger);
		}
		.log[data-level='Warning'] {
			border-left-color: var(--uui-color-warning);
		}
		.summary {
			display: flex;
			flex-direction: column;
			gap: var(--uui-size-space-2);
			width: 100%;
			padding: var(--uui-size-space-3) var(--uui-size-space-4);
			border: 0;
			background: none;
			color: var(--uui-color-text);
			font: inherit;
			text-align: start;
			cursor: pointer;
		}
		.meta {
			display: flex;
			align-items: center;
			gap: var(--uui-size-space-3);
			color: var(--uui-color-text-alt);
			font-size: 12px;
		}
		.meta .exception {
			margin-left: auto;
			color: var(--uui-color-danger);
		}
		.message {
			display: -webkit-box;
			-webkit-line-clamp: 3;
			-webkit-box-orient: vertical;
			overflow: hidden;
			overflow-wrap: anywhere;
		}
		.summary[aria-expanded='true'] .message {
			display: block;
		}

		.details {
			padding: 0 var(--uui-size-space-4) var(--uui-size-space-4);
			font-size: 12px;
		}
		.exception-text {
			margin: 0 0 var(--uui-size-space-3);
			padding: var(--uui-size-space-3);
			max-height: 240px;
			overflow: auto;
			background: var(--uui-color-surface-alt);
			white-space: pre-wrap;
			overflow-wrap: anywhere;
		}
		dl {
			margin: 0;
		}
		dl div {
			display: grid;
			grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
			gap: var(--uui-size-space-3);
			padding: var(--uui-size-space-1) 0;
			border-top: 1px solid var(--uui-color-divider, #f0f0f0);
		}
		dt {
			font-weight: 700;
			overflow-wrap: anywhere;
		}
		dd {
			margin: 0;
			overflow-wrap: anywhere;
		}

		#empty {
			color: var(--uui-color-text-alt);
			text-align: center;
		}

		#pager {
			display: flex;
			align-items: center;
			justify-content: center;
			gap: var(--uui-size-space-4);
			margin-top: var(--uui-size-space-4);
		}
	`;
}

export default UmbMicroLogSearchViewElement;

declare global {
	interface HTMLElementTagNameMap {
		'umb-micro-log-search-view': UmbMicroLogSearchViewElement;
	}
}
