import { normalizeArticleKey } from "../../src/shared/article-key.js";
import { DEFAULT_LOCALES, MAX_COMMENT_BODY_CHARS, MAX_NICKNAME_CHARS } from "../../src/shared/constants.js";
const HYDRATED_EVENT = 'd1-anon:hydrated';
const LIKE_UPDATED_EVENT = 'd1-anon:like-updated';
const DEFAULT_TOKEN_KEY = 'd1_anon_visitor_token';
const COPY = {
    en: {
        title: 'Comments',
        likeArticle: 'Like article',
        likedArticle: 'Liked',
        nicknameLabel: 'Nickname (optional)',
        nicknamePlaceholder: 'Leave blank for a random neutral name',
        bodyLabel: 'Comment (plain text only)',
        bodyPlaceholder: 'Write a thoughtful response — no account required...',
        notifyLabel: 'Notify me by email when an approved reply is posted',
        emailPlaceholder: 'you@example.com (stored only for reply alerts)',
        submit: 'Submit comment',
        submitting: 'Submitting...',
        replyToPrefix: 'Replying to',
        cancelReply: 'Cancel',
        replyButton: 'Reply',
        loadMore: 'Load older comments',
        loading: 'Loading comments...',
        emptyState: 'No approved comments yet. Be the first to share a note.',
        pendingSuccess: 'Submitted for moderation. Your comment will appear after review.',
        giscusBadge: 'Migrated from Giscus',
        deletedLabel: '[deleted]',
        privacyNote: 'Plain text only. No account required; rate limits use a salted IP hash.',
        rateLimited: 'Too many requests — please pause a moment before trying again.',
        loadError: 'Failed to load comments.',
        likeError: 'Unable to update like.',
        submitError: 'Failed to submit comment.',
        likeAriaLabel: 'Like article',
    },
    zh: {
        title: '评论与讨论',
        likeArticle: '点赞文章',
        likedArticle: '已点赞',
        nicknameLabel: '昵称（可选）',
        nicknamePlaceholder: '留空将由服务端生成随机中性昵称',
        bodyLabel: '评论正文（纯文本渲染）',
        bodyPlaceholder: '无需登录或邮箱即可发表评论…',
        notifyLabel: '有新回复通过审核时邮件通知我',
        emailPlaceholder: 'you@example.com（仅用于回复提醒，可一键退订）',
        submit: '提交评论（审核后公开）',
        submitting: '提交中…',
        replyToPrefix: '正在回复',
        cancelReply: '取消',
        replyButton: '回复',
        loadMore: '加载更早评论',
        loading: '正在加载评论…',
        emptyState: '暂无已审核评论，欢迎留下第一条反馈。',
        pendingSuccess: '已提交，等待站主审核通过后公开显示。',
        giscusBadge: '由 Giscus 迁移',
        deletedLabel: '[已删除]',
        privacyNote: '纯文本安全渲染，无需账号；服务端仅以加盐 IP 哈希做频次限制。',
        rateLimited: '操作过于频繁，请稍后再试。',
        loadError: '加载评论失败。',
        likeError: '更新点赞状态失败。',
        submitError: '提交评论失败。',
        likeAriaLabel: '点赞文章',
    },
};
const WIDGET_STYLES = `
:host {
  --d1-bg: #ffffff;
  --d1-surface: #fafaf9;
  --d1-surface-2: #f5f5f4;
  --d1-text: #18181b;
  --d1-muted: #52525b;
  --d1-border: #e7e5e4;
  --d1-accent: #d95b16;
  --d1-accent-ink: #ffffff;
  --d1-accent-soft: #ffedd5;
  --d1-danger: #b91c1c;
  --d1-warn-bg: #fef3c7;
  --d1-warn-ink: #92400e;
  --d1-ok-bg: #dcfce7;
  --d1-ok-ink: #166534;
  display: block;
  font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  color: var(--d1-text);
  line-height: 1.55;
}
:host([data-resolved-theme="dark"]) {
  --d1-bg: #1c1b1a;
  --d1-surface: #262422;
  --d1-surface-2: #2f2c29;
  --d1-text: #f4f4f5;
  --d1-muted: #a1a1aa;
  --d1-border: #3f3b37;
  --d1-accent: #f97316;
  --d1-accent-ink: #ffffff;
  --d1-accent-soft: #431407;
  --d1-danger: #f87171;
  --d1-warn-bg: #451a03;
  --d1-warn-ink: #fcd34d;
  --d1-ok-bg: #052e16;
  --d1-ok-ink: #86efac;
}
*, *::before, *::after { box-sizing: border-box; }
.wrap {
  background: var(--d1-bg);
  border: 1px solid var(--d1-border);
  border-radius: 12px;
  padding: 16px;
}
.header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--d1-border);
  margin-bottom: 12px;
}
.title-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
}
.title {
  margin: 0;
  font-size: 1.08rem;
  font-weight: 700;
}
.count-pill {
  font-size: 0.76rem;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--d1-surface-2);
  color: var(--d1-muted);
  font-weight: 600;
}
.btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  font-size: 0.84rem;
  font-weight: 600;
  border-radius: 8px;
  border: 1px solid var(--d1-border);
  background: var(--d1-surface);
  color: var(--d1-text);
  cursor: pointer;
  transition: background 120ms ease, border-color 120ms ease;
}
.btn:hover:not(:disabled) {
  border-color: var(--accent, var(--d1-accent));
}
.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.btn-primary {
  background: var(--d1-accent);
  border-color: var(--d1-accent);
  color: var(--d1-accent-ink);
}
.btn-liked {
  background: var(--d1-accent-soft);
  border-color: var(--d1-accent);
  color: var(--d1-accent);
}
.btn-ghost {
  background: transparent;
  border-color: transparent;
  color: var(--d1-muted);
  padding: 3px 8px;
  font-size: 0.8rem;
}
.btn-ghost:hover:not(:disabled) {
  color: var(--d1-accent);
  border-color: transparent;
}
.form {
  display: flex;
  flex-direction: column;
  gap: 8px;
  background: var(--d1-surface);
  border: 1px solid var(--d1-border);
  border-radius: 10px;
  padding: 12px;
  margin-bottom: 14px;
}
.reply-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 6px;
  background: var(--d1-accent-soft);
  font-size: 0.82rem;
  font-weight: 600;
}
.field-label {
  display: block;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--d1-muted);
  margin-bottom: 3px;
}
.input, .textarea {
  width: 100%;
  font: inherit;
  font-size: 0.88rem;
  color: var(--d1-text);
  background: var(--d1-bg);
  border: 1px solid var(--d1-border);
  border-radius: 8px;
  padding: 7px 10px;
}
.textarea {
  min-height: 62px;
  resize: vertical;
}
.input:focus, .textarea:focus {
  outline: 2px solid var(--d1-accent);
  outline-offset: 1px;
}
.hp-field {
  position: absolute;
  left: -9999px;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}
.form-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.notify-box {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.checkbox-row {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 0.82rem;
  color: var(--d1-muted);
  cursor: pointer;
}
.meta-note {
  font-size: 0.76rem;
  color: var(--d1-muted);
}
.banner {
  padding: 10px 12px;
  border-radius: 8px;
  font-size: 0.85rem;
  font-weight: 500;
  margin-bottom: 14px;
}
.banner-ok {
  background: var(--d1-ok-bg);
  color: var(--d1-ok-ink);
}
.banner-err {
  background: var(--d1-warn-bg);
  color: var(--d1-warn-ink);
}
.thread-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.comment-card {
  border: 1px solid var(--d1-border);
  border-radius: 10px;
  padding: 12px 14px;
  background: var(--d1-bg);
}
.comment-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
  font-size: 0.82rem;
}
.author {
  font-weight: 700;
  color: var(--d1-text);
}
.source-tag {
  font-size: 0.72rem;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--d1-surface-2);
  color: var(--d1-muted);
  border: 1px solid var(--d1-border);
}
.timestamp {
  color: var(--d1-muted);
  font-size: 0.76rem;
}
.comment-body {
  margin: 0 0 8px 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font-size: 0.92rem;
}
.comment-body.tombstone {
  font-style: italic;
  color: var(--d1-muted);
}
.reply-target {
  color: var(--d1-accent);
  font-weight: 600;
  margin-right: 6px;
  font-size: 0.82rem;
}
.comment-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}
.replies {
  margin-top: 10px;
  padding-left: 14px;
  border-left: 2px solid var(--d1-border);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.reply-item {
  background: var(--d1-surface);
  border-radius: 8px;
  padding: 10px 12px;
}
.load-more-row {
  display: flex;
  justify-content: center;
  margin-top: 14px;
}
`;
export function getOrCreateVisitorToken(storageKey = DEFAULT_TOKEN_KEY) {
    try {
        const existing = window.localStorage.getItem(storageKey);
        if (existing && existing.length >= 8)
            return existing;
        const generated = typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `vt_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
        window.localStorage.setItem(storageKey, generated);
        return generated;
    }
    catch {
        return `mem_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`;
    }
}
function resolveLang(raw) {
    const candidate = (raw || document.documentElement.lang || 'en').toLowerCase();
    return candidate.startsWith('zh') ? 'zh' : 'en';
}
function resolveTheme(attr) {
    if (attr === 'dark' || attr === 'light')
        return attr;
    const htmlTheme = document.documentElement.getAttribute('data-theme');
    if (htmlTheme === 'dark' || htmlTheme === 'light')
        return htmlTheme;
    if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
    }
    return 'light';
}
function formatDate(iso, lang) {
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime()))
        return iso;
    try {
        return new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        }).format(parsed);
    }
    catch {
        return iso.slice(0, 16).replace('T', ' ');
    }
}
export class D1AnonCommentsElement extends HTMLElement {
    static observedAttributes = ['api-base', 'article-key', 'locales', 'lang', 'theme', 'eager'];
    #root;
    #observer = null;
    #themeObserver = null;
    #hydrated = false;
    #loading = false;
    #submitting = false;
    #thread = null;
    #extraRoots = [];
    #extraReplies = {};
    #replyTarget = null;
    #statusBanner = null;
    #draftNickname = '';
    #draftBody = '';
    #draftEmail = '';
    #draftNotify = false;
    #fetchImpl = null;
    constructor() {
        super();
        this.#root = this.attachShadow({ mode: 'open' });
    }
    set fetchImpl(fn) {
        this.#fetchImpl = fn;
    }
    get fetchImpl() {
        return this.#fetchImpl;
    }
    connectedCallback() {
        this.syncTheme();
        this.#themeObserver = new MutationObserver(() => this.syncTheme());
        this.#themeObserver.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['data-theme', 'class'],
        });
        window.addEventListener(LIKE_UPDATED_EVENT, this.#handleExternalLikeUpdate);
        this.render();
        if (this.getAttribute('eager') === 'true' || typeof IntersectionObserver === 'undefined') {
            void this.loadThread();
            return;
        }
        this.#observer = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
                this.#observer?.disconnect();
                this.#observer = null;
                if (!this.#hydrated && !this.#loading) {
                    void this.loadThread();
                }
            }
        }, { rootMargin: '240px' });
        this.#observer.observe(this);
    }
    disconnectedCallback() {
        this.#observer?.disconnect();
        this.#themeObserver?.disconnect();
        window.removeEventListener(LIKE_UPDATED_EVENT, this.#handleExternalLikeUpdate);
    }
    attributeChangedCallback(name) {
        if (name === 'theme') {
            this.syncTheme();
            return;
        }
        if (name === 'article-key' || name === 'api-base' || name === 'locales') {
            if (this.isConnected && this.#hydrated) {
                void this.loadThread();
            }
        }
        else if (this.isConnected) {
            this.render();
        }
    }
    syncTheme() {
        this.setAttribute('data-resolved-theme', resolveTheme(this.getAttribute('theme')));
    }
    #getFetch() {
        if (this.#fetchImpl)
            return this.#fetchImpl;
        const globalObj = window;
        if (typeof globalObj.__D1_ANON_FETCH__ === 'function') {
            return globalObj.__D1_ANON_FETCH__;
        }
        return window.fetch.bind(window);
    }
    #getApiBase() {
        return (this.getAttribute('api-base') ?? '').replace(/\/+$/, '');
    }
    #getLocales() {
        const raw = this.getAttribute('locales');
        if (!raw)
            return [...DEFAULT_LOCALES];
        const items = raw
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
        return items.length > 0 ? items : [...DEFAULT_LOCALES];
    }
    getResolvedArticleKey() {
        const raw = this.getAttribute('article-key') ?? window.location.pathname;
        return normalizeArticleKey(raw, this.#getLocales());
    }
    #getVisitorToken() {
        const key = this.getAttribute('visitor-token-key') ?? DEFAULT_TOKEN_KEY;
        return getOrCreateVisitorToken(key);
    }
    #handleExternalLikeUpdate = (event) => {
        const detail = event.detail;
        if (!detail || !this.#thread)
            return;
        if (detail.articleKey !== this.#thread.articleKey)
            return;
        if (detail.targetType === 'article') {
            this.#thread.articleLikes = {
                count: detail.count,
                viewerLiked: detail.liked,
            };
            this.render();
        }
    };
    async loadThread(cursor) {
        if (this.#loading)
            return;
        this.#loading = true;
        this.render();
        try {
            const copy = COPY[resolveLang(this.getAttribute('lang'))];
            const articleKey = this.getResolvedArticleKey();
            const visitorToken = this.#getVisitorToken();
            const params = new URLSearchParams({
                article_key: articleKey,
                visitor_token: visitorToken,
            });
            if (cursor)
                params.set('cursor', cursor);
            const endpoint = `${this.#getApiBase()}/api/comments?${params.toString()}`;
            const res = await this.#getFetch()(endpoint, { method: 'GET' });
            const data = (await res.json());
            if (!res.ok) {
                throw new Error(data.error ?? `HTTP ${res.status}`);
            }
            if (!cursor) {
                this.#thread = data;
                this.#extraRoots = [];
                this.#extraReplies = {};
                window.dispatchEvent(new CustomEvent(HYDRATED_EVENT, {
                    detail: {
                        articleKey: data.articleKey,
                        articleLikes: data.articleLikes,
                        totalApproved: data.totalApproved,
                        telemetry: data.telemetry,
                    },
                }));
            }
            else if (this.#thread) {
                this.#extraRoots = [...this.#extraRoots, ...data.comments];
                for (const [parentId, replies] of Object.entries(data.repliesByParent)) {
                    this.#extraReplies[parentId] = [...(this.#extraReplies[parentId] ?? []), ...replies];
                }
                this.#thread.nextCursor = data.nextCursor;
                this.#thread.hasMore = data.hasMore;
            }
            this.#hydrated = true;
            this.#statusBanner =
                this.#statusBanner?.kind === 'err' ? null : this.#statusBanner;
            void copy;
        }
        catch (error) {
            const copy = COPY[resolveLang(this.getAttribute('lang'))];
            this.#statusBanner = {
                kind: 'err',
                text: error instanceof Error ? error.message : copy.loadError,
            };
        }
        finally {
            this.#loading = false;
            this.render();
        }
    }
    async #toggleLike(targetType, targetId = '') {
        if (!this.#thread)
            return;
        const copy = COPY[resolveLang(this.getAttribute('lang'))];
        const visitorToken = this.#getVisitorToken();
        const endpoint = `${this.#getApiBase()}/api/likes`;
        try {
            const res = await this.#getFetch()(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    articleKey: this.#thread.articleKey,
                    targetType,
                    targetId,
                    visitorToken,
                    action: 'toggle',
                }),
            });
            const data = (await res.json());
            if (!res.ok) {
                this.#statusBanner = {
                    kind: 'err',
                    text: res.status === 429 ? copy.rateLimited : (data.error ?? `HTTP ${res.status}`),
                };
                this.render();
                return;
            }
            if (targetType === 'article') {
                this.#thread.articleLikes = { count: data.count, viewerLiked: data.liked };
                window.dispatchEvent(new CustomEvent(LIKE_UPDATED_EVENT, { detail: data }));
            }
            else {
                const updateItem = (item) => {
                    if (item.id === targetId) {
                        item.likes = data.count;
                        item.viewerLiked = data.liked;
                    }
                };
                this.#thread.comments.forEach(updateItem);
                this.#extraRoots.forEach(updateItem);
                Object.values(this.#thread.repliesByParent).forEach((arr) => arr.forEach(updateItem));
                Object.values(this.#extraReplies).forEach((arr) => arr.forEach(updateItem));
            }
            this.render();
        }
        catch (error) {
            this.#statusBanner = {
                kind: 'err',
                text: error instanceof Error ? error.message : copy.likeError,
            };
            this.render();
        }
    }
    async #submitComment(hpValue) {
        if (this.#submitting)
            return;
        const copy = COPY[resolveLang(this.getAttribute('lang'))];
        const articleKey = this.getResolvedArticleKey();
        const body = this.#draftBody.trim();
        if (!body)
            return;
        this.#submitting = true;
        this.#statusBanner = null;
        this.render();
        try {
            const res = await this.#getFetch()(`${this.#getApiBase()}/api/comments`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    articleKey,
                    nickname: this.#draftNickname.trim(),
                    body,
                    replyToId: this.#replyTarget?.id ?? null,
                    notifyOnReply: this.#draftNotify,
                    email: this.#draftNotify ? this.#draftEmail.trim() : '',
                    website: hpValue,
                    mountToken: this.#thread?.mountToken ?? null,
                }),
            });
            const data = (await res.json());
            if (!res.ok) {
                this.#statusBanner = {
                    kind: 'err',
                    text: res.status === 429 ? copy.rateLimited : (data.error ?? `HTTP ${res.status}`),
                };
            }
            else {
                this.#draftBody = '';
                this.#replyTarget = null;
                this.#statusBanner = { kind: 'ok', text: copy.pendingSuccess };
                this.dispatchEvent(new CustomEvent('d1-anon:submitted', { detail: data, bubbles: true }));
            }
        }
        catch (error) {
            this.#statusBanner = {
                kind: 'err',
                text: error instanceof Error ? error.message : copy.submitError,
            };
        }
        finally {
            this.#submitting = false;
            this.render();
        }
    }
    render() {
        const lang = resolveLang(this.getAttribute('lang'));
        const copy = COPY[lang];
        const thread = this.#thread;
        this.#root.replaceChildren();
        const styleEl = document.createElement('style');
        styleEl.textContent = WIDGET_STYLES;
        this.#root.appendChild(styleEl);
        const wrap = document.createElement('section');
        wrap.className = 'wrap';
        wrap.setAttribute('aria-label', copy.title);
        // Header
        const header = document.createElement('div');
        header.className = 'header';
        const titleRow = document.createElement('div');
        titleRow.className = 'title-row';
        const h3 = document.createElement('h3');
        h3.className = 'title';
        h3.textContent = copy.title;
        const countPill = document.createElement('span');
        countPill.className = 'count-pill';
        countPill.textContent = String(thread?.totalApproved ?? 0);
        titleRow.append(h3, countPill);
        const likeBtn = document.createElement('button');
        likeBtn.type = 'button';
        likeBtn.className = `btn ${thread?.articleLikes.viewerLiked ? 'btn-liked' : ''}`;
        likeBtn.textContent = `${thread?.articleLikes.viewerLiked ? '♥' : '♡'} ${thread?.articleLikes.viewerLiked ? copy.likedArticle : copy.likeArticle} (${thread?.articleLikes.count ?? 0})`;
        likeBtn.addEventListener('click', () => {
            void this.#toggleLike('article', '');
        });
        header.append(titleRow, likeBtn);
        wrap.appendChild(header);
        // Status Banner
        if (this.#statusBanner) {
            const banner = document.createElement('div');
            banner.className = `banner ${this.#statusBanner.kind === 'ok' ? 'banner-ok' : 'banner-err'}`;
            banner.setAttribute('role', 'status');
            banner.textContent = this.#statusBanner.text;
            wrap.appendChild(banner);
        }
        // Comment Form
        const form = document.createElement('form');
        form.className = 'form';
        if (this.#replyTarget) {
            const replyBanner = document.createElement('div');
            replyBanner.className = 'reply-banner';
            const label = document.createElement('span');
            label.textContent = `${copy.replyToPrefix} ${this.#replyTarget.nickname}`;
            const cancelBtn = document.createElement('button');
            cancelBtn.type = 'button';
            cancelBtn.className = 'btn btn-ghost';
            cancelBtn.textContent = copy.cancelReply;
            cancelBtn.addEventListener('click', () => {
                this.#replyTarget = null;
                this.render();
            });
            replyBanner.append(label, cancelBtn);
            form.appendChild(replyBanner);
        }
        const hpInput = document.createElement('input');
        hpInput.type = 'text';
        hpInput.name = 'website';
        hpInput.tabIndex = -1;
        hpInput.autocomplete = 'off';
        hpInput.className = 'hp-field';
        hpInput.setAttribute('aria-hidden', 'true');
        form.appendChild(hpInput);
        const nickLabel = document.createElement('label');
        nickLabel.className = 'field-label';
        nickLabel.textContent = copy.nicknameLabel;
        const nickInput = document.createElement('input');
        nickInput.type = 'text';
        nickInput.className = 'input';
        nickInput.maxLength = MAX_NICKNAME_CHARS;
        nickInput.placeholder = copy.nicknamePlaceholder;
        nickInput.value = this.#draftNickname;
        nickInput.addEventListener('input', () => {
            this.#draftNickname = nickInput.value;
        });
        nickLabel.appendChild(nickInput);
        form.appendChild(nickLabel);
        const bodyLabel = document.createElement('label');
        bodyLabel.className = 'field-label';
        bodyLabel.textContent = copy.bodyLabel;
        const bodyTextarea = document.createElement('textarea');
        bodyTextarea.className = 'textarea';
        bodyTextarea.required = true;
        bodyTextarea.maxLength = MAX_COMMENT_BODY_CHARS;
        bodyTextarea.placeholder = copy.bodyPlaceholder;
        bodyTextarea.value = this.#draftBody;
        bodyLabel.appendChild(bodyTextarea);
        form.appendChild(bodyLabel);
        const charCounter = document.createElement('span');
        charCounter.className = 'meta-note';
        charCounter.textContent = `${this.#draftBody.length} / ${MAX_COMMENT_BODY_CHARS}`;
        bodyTextarea.addEventListener('input', () => {
            this.#draftBody = bodyTextarea.value;
            charCounter.textContent = `${this.#draftBody.length} / ${MAX_COMMENT_BODY_CHARS}`;
        });
        const canNotify = thread ? thread.capabilities.replyNotificationsEnabled : false;
        if (canNotify) {
            const notifyBox = document.createElement('div');
            notifyBox.className = 'notify-box';
            const checkboxRow = document.createElement('label');
            checkboxRow.className = 'checkbox-row';
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.checked = this.#draftNotify;
            const cbText = document.createElement('span');
            cbText.textContent = copy.notifyLabel;
            checkboxRow.append(checkbox, cbText);
            notifyBox.appendChild(checkboxRow);
            const emailInput = document.createElement('input');
            emailInput.type = 'email';
            emailInput.className = 'input';
            emailInput.placeholder = copy.emailPlaceholder;
            emailInput.value = this.#draftEmail;
            emailInput.hidden = !this.#draftNotify;
            emailInput.required = this.#draftNotify;
            emailInput.addEventListener('input', () => {
                this.#draftEmail = emailInput.value;
            });
            checkbox.addEventListener('change', () => {
                this.#draftNotify = checkbox.checked;
                emailInput.hidden = !this.#draftNotify;
                emailInput.required = this.#draftNotify;
            });
            notifyBox.appendChild(emailInput);
            form.appendChild(notifyBox);
        }
        const footer = document.createElement('div');
        footer.className = 'form-footer';
        const privacyNote = document.createElement('span');
        privacyNote.className = 'meta-note';
        privacyNote.textContent = `${copy.privacyNote} (${charCounter.textContent})`;
        bodyTextarea.addEventListener('input', () => {
            privacyNote.textContent = `${copy.privacyNote} (${this.#draftBody.length} / ${MAX_COMMENT_BODY_CHARS})`;
        });
        const submitBtn = document.createElement('button');
        submitBtn.type = 'submit';
        submitBtn.className = 'btn btn-primary';
        submitBtn.disabled = this.#submitting;
        submitBtn.textContent = this.#submitting ? copy.submitting : copy.submit;
        footer.append(privacyNote, submitBtn);
        form.appendChild(footer);
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            void this.#submitComment(hpInput.value);
        });
        wrap.appendChild(form);
        // Comment List
        if (this.#loading && !thread) {
            const loadingEl = document.createElement('p');
            loadingEl.className = 'meta-note';
            loadingEl.textContent = copy.loading;
            wrap.appendChild(loadingEl);
        }
        else if (thread) {
            const allRoots = [...thread.comments, ...this.#extraRoots];
            if (allRoots.length === 0) {
                const emptyEl = document.createElement('p');
                emptyEl.className = 'meta-note';
                emptyEl.textContent = copy.emptyState;
                wrap.appendChild(emptyEl);
            }
            else {
                const list = document.createElement('div');
                list.className = 'thread-list';
                for (const comment of allRoots) {
                    const card = this.#renderCommentCard(comment, lang, copy, false);
                    const replies = [
                        ...(thread.repliesByParent[comment.id] ?? []),
                        ...(this.#extraReplies[comment.id] ?? []),
                    ];
                    if (replies.length > 0) {
                        const repliesWrap = document.createElement('div');
                        repliesWrap.className = 'replies';
                        for (const reply of replies) {
                            repliesWrap.appendChild(this.#renderCommentCard(reply, lang, copy, true));
                        }
                        card.appendChild(repliesWrap);
                    }
                    list.appendChild(card);
                }
                wrap.appendChild(list);
                if (thread.hasMore && thread.nextCursor) {
                    const loadMoreRow = document.createElement('div');
                    loadMoreRow.className = 'load-more-row';
                    const loadMoreBtn = document.createElement('button');
                    loadMoreBtn.type = 'button';
                    loadMoreBtn.className = 'btn';
                    loadMoreBtn.disabled = this.#loading;
                    loadMoreBtn.textContent = this.#loading ? copy.loading : copy.loadMore;
                    loadMoreBtn.addEventListener('click', () => {
                        if (thread.nextCursor)
                            void this.loadThread(thread.nextCursor);
                    });
                    loadMoreRow.appendChild(loadMoreBtn);
                    wrap.appendChild(loadMoreRow);
                }
            }
        }
        this.#root.appendChild(wrap);
    }
    #renderCommentCard(comment, lang, copy, isReply) {
        const card = document.createElement('article');
        card.className = isReply ? 'reply-item' : 'comment-card';
        const meta = document.createElement('div');
        meta.className = 'comment-meta';
        const author = document.createElement('span');
        author.className = 'author';
        author.textContent = comment.isDeletedTombstone ? copy.deletedLabel : comment.nickname;
        meta.appendChild(author);
        if (comment.source === 'giscus') {
            const badge = document.createElement('span');
            badge.className = 'source-tag';
            badge.textContent = copy.giscusBadge;
            meta.appendChild(badge);
        }
        const time = document.createElement('span');
        time.className = 'timestamp';
        time.textContent = formatDate(comment.createdAt, lang);
        meta.appendChild(time);
        card.appendChild(meta);
        const bodyEl = document.createElement('p');
        bodyEl.className = `comment-body ${comment.isDeletedTombstone ? 'tombstone' : ''}`;
        if (isReply && comment.replyToNickname && !comment.isDeletedTombstone) {
            const targetSpan = document.createElement('span');
            targetSpan.className = 'reply-target';
            targetSpan.textContent = `@${comment.replyToNickname}`;
            bodyEl.appendChild(targetSpan);
            bodyEl.appendChild(document.createTextNode(comment.body));
        }
        else {
            bodyEl.textContent = comment.isDeletedTombstone ? copy.deletedLabel : comment.body;
        }
        card.appendChild(bodyEl);
        if (!comment.isDeletedTombstone) {
            const actions = document.createElement('div');
            actions.className = 'comment-actions';
            const likeBtn = document.createElement('button');
            likeBtn.type = 'button';
            likeBtn.className = `btn btn-ghost`;
            likeBtn.textContent = `${comment.viewerLiked ? '♥' : '♡'} ${comment.likes}`;
            likeBtn.addEventListener('click', () => {
                void this.#toggleLike('comment', comment.id);
            });
            const replyBtn = document.createElement('button');
            replyBtn.type = 'button';
            replyBtn.className = 'btn btn-ghost';
            replyBtn.textContent = copy.replyButton;
            replyBtn.addEventListener('click', () => {
                this.#replyTarget = comment;
                this.render();
                const textarea = this.#root.querySelector('textarea');
                textarea?.focus();
            });
            actions.append(likeBtn, replyBtn);
            card.appendChild(actions);
        }
        return card;
    }
}
export class D1ArticleLikeElement extends HTMLElement {
    static observedAttributes = ['lang', 'theme'];
    #root;
    #count = 0;
    #liked = false;
    #articleKey = '';
    constructor() {
        super();
        this.#root = this.attachShadow({ mode: 'open' });
    }
    connectedCallback() {
        const locales = (this.getAttribute('locales') ?? 'en')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
        this.#articleKey = normalizeArticleKey(this.getAttribute('article-key') ?? window.location.pathname, locales);
        window.addEventListener(HYDRATED_EVENT, this.#onHydrated);
        window.addEventListener(LIKE_UPDATED_EVENT, this.#onLikeUpdated);
        this.render();
    }
    disconnectedCallback() {
        window.removeEventListener(HYDRATED_EVENT, this.#onHydrated);
        window.removeEventListener(LIKE_UPDATED_EVENT, this.#onLikeUpdated);
    }
    attributeChangedCallback() {
        if (this.isConnected)
            this.render();
    }
    #onHydrated = (event) => {
        const detail = event.detail;
        if (!detail || detail.articleKey !== this.#articleKey)
            return;
        this.#count = detail.articleLikes.count;
        this.#liked = detail.articleLikes.viewerLiked;
        this.render();
    };
    #onLikeUpdated = (event) => {
        const detail = event.detail;
        if (!detail || detail.articleKey !== this.#articleKey || detail.targetType !== 'article')
            return;
        this.#count = detail.count;
        this.#liked = detail.liked;
        this.render();
    };
    async #toggle() {
        const apiBase = (this.getAttribute('api-base') ?? '').replace(/\/+$/, '');
        const visitorToken = getOrCreateVisitorToken(this.getAttribute('visitor-token-key') ?? DEFAULT_TOKEN_KEY);
        const globalObj = window;
        const fetchFn = typeof globalObj.__D1_ANON_FETCH__ === 'function'
            ? globalObj.__D1_ANON_FETCH__
            : window.fetch.bind(window);
        const res = await fetchFn(`${apiBase}/api/likes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                articleKey: this.#articleKey,
                targetType: 'article',
                targetId: '',
                visitorToken,
                action: 'toggle',
            }),
        });
        if (!res.ok)
            return;
        const data = (await res.json());
        this.#count = data.count;
        this.#liked = data.liked;
        window.dispatchEvent(new CustomEvent(LIKE_UPDATED_EVENT, { detail: data }));
        this.render();
    }
    render() {
        const copy = COPY[resolveLang(this.getAttribute('lang'))];
        this.#root.replaceChildren();
        const style = document.createElement('style');
        style.textContent = `
      button {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        border-radius: 999px;
        border: 1px solid ${this.#liked ? 'var(--accent, #d95b16)' : 'var(--border, #e7e5e4)'};
        background: ${this.#liked ? 'var(--accent-soft, #ffedd5)' : 'var(--surface, #ffffff)'};
        color: ${this.#liked ? 'var(--accent, #d95b16)' : 'var(--ink, #18181b)'};
        font: inherit;
        font-size: 0.875rem;
        font-weight: 600;
        cursor: pointer;
      }
    `;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('aria-label', `${copy.likeAriaLabel} (${this.#count})`);
        btn.textContent = `${this.#liked ? '♥' : '♡'} ${this.#count}`;
        btn.addEventListener('click', () => {
            void this.#toggle();
        });
        this.#root.append(style, btn);
    }
}
export function registerD1AnonComments() {
    if (typeof customElements === 'undefined')
        return;
    if (!customElements.get('d1-anon-comments')) {
        customElements.define('d1-anon-comments', D1AnonCommentsElement);
    }
    if (!customElements.get('d1-article-like')) {
        customElements.define('d1-article-like', D1ArticleLikeElement);
    }
}
if (typeof window !== 'undefined' &&
    typeof customElements !== 'undefined' &&
    window.__D1_ANON_DEFER_REGISTER__ !== true) {
    registerD1AnonComments();
}
