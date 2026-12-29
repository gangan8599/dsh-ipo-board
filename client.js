window.__ModuleLoader__.load({
  id: '@local/dsh-ipo-board',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useRef, useCallback, useContext, useMemo } = React;

    const NS = 'dsh-ipo-board';
    const PANEL_ID = 'dsh-ipo-board';
    const ORDER = 32;
    const BOARD_URL = 'http://127.0.0.1:3210';
    let launchInFlight = null;
    let restoreFailure = null;
    let restorePanel = false;

    const ZH = {
      'panel.label': 'IPO 看板',
      'launch.loading': '正在打开 IPO 看板…',
      'launch.loadingHint': '正在切换到完整看板界面。',
      'launch.openInBrowser': '在系统浏览器中打开',
      'launch.retry': '重试打开',
      'launch.details': '技术详情',
      'launch.browserMissingTitle': '内置浏览器不可用',
      'launch.browserMissingDetail': '当前 DSH 没有可用的内置浏览器标签页。请使用 DSH 桌面端并确认内置浏览器功能已启用。',
      'launch.noSessionTitle': '暂时无法打开内置浏览器',
      'launch.noSessionDetail': '当前没有可用的会话界面。请确认已选中会话且窗口可见，然后重试。',
      'launch.failedTitle': '无法打开内置浏览器',
      'launch.failedDetail': 'DSH 未能打开内置浏览器。请确认已选中会话，然后重试。',
    };

    const EN = {
      'panel.label': 'IPO board',
      'launch.loading': 'Opening the IPO board…',
      'launch.loadingHint': 'Switching to the full board view.',
      'launch.openInBrowser': 'Open in system browser',
      'launch.retry': 'Try again',
      'launch.details': 'Technical details',
      'launch.browserMissingTitle': 'Built-in browser unavailable',
      'launch.browserMissingDetail': 'The built-in Browser tab is not available in this DSH app. Use the DSH desktop app with the built-in Browser feature enabled.',
      'launch.noSessionTitle': 'Cannot open the built-in browser yet',
      'launch.noSessionDetail': 'No session view is available. Make sure a session is selected and its window is visible, then try again.',
      'launch.failedTitle': 'Cannot open the built-in browser',
      'launch.failedDetail': 'DSH could not open the built-in browser. Make sure a session is selected, then try again.',
    };

    function makeT(dict) {
      return (key, params) => {
        const template = dict[key] ?? ZH[key] ?? key;
        if (typeof template !== 'string') return key;
        if (!params) return template;
        return template.replace(/\{(\w+)\}/g, (_, name) => (
          params[name] === undefined ? '' : String(params[name])
        ));
      };
    }

    const LocaleContext = React.createContext(null);

    function LocaleProvider({ localeCtx, children }) {
      const [snapshot, setSnapshot] = useState(() => localeCtx.locale.getSnapshot());
      useEffect(() => {
        const unsubscribe = localeCtx.locale.subscribe(() => setSnapshot(localeCtx.locale.getSnapshot()));
        return () => {
          if (typeof unsubscribe === 'function') unsubscribe();
        };
      }, [localeCtx]);
      const localeId = typeof snapshot.active === 'string' && snapshot.active
        ? snapshot.active
        : (typeof snapshot.locale === 'string' && snapshot.locale ? snapshot.locale : 'zh');
      const value = useMemo(() => ({
        t: makeT(/^en/i.test(localeId) ? EN : ZH),
        locale: localeId,
      }), [localeId]);
      return h(LocaleContext.Provider, { value }, children);
    }

    function useLocale() {
      return useContext(LocaleContext) || { t: makeT(ZH), locale: 'zh' };
    }

    function PanelIcon(props) {
      const size = props && typeof props.size === 'number' ? props.size : 20;
      return h('svg', {
        className: 'ipb-icon',
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.7,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      },
        h('path', { d: 'M3.8 19.2h16.4' }),
        h('path', { d: 'M5.4 15.8l4.4-4.4 3.1 3.1 5.7-5.9' }),
        h('path', { d: 'M15 8.6h3.6v3.6' }),
      );
    }

    const buttonBase = {
      appearance: 'none',
      font: 'inherit',
      fontSize: '12px',
      lineHeight: '1.3',
      border: '1px solid var(--dsw-alias-border-l1)',
      background: 'var(--dsw-alias-bg-layer-1)',
      color: 'var(--dsw-alias-label-primary)',
      borderRadius: '8px',
      padding: '6px 10px',
      cursor: 'pointer',
    };

    const styles = {
      root: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        minHeight: '0',
        padding: '24px',
        boxSizing: 'border-box',
        background: 'var(--dsw-alias-bg-base)',
        color: 'var(--dsw-alias-label-primary)',
        font: 'inherit',
        fontSize: '13px',
        lineHeight: '1.5',
      },
      card: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '10px',
        maxWidth: '520px',
        textAlign: 'center',
      },
      icon: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '44px',
        height: '44px',
        borderRadius: '12px',
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-layer-1)',
        color: 'var(--dsw-alias-label-primary)',
      },
      title: {
        margin: '0',
        fontSize: '16px',
        fontWeight: 600,
        color: 'var(--dsw-alias-label-primary)',
      },
      text: {
        margin: '0',
        fontSize: '13px',
        lineHeight: '1.65',
        color: 'var(--dsw-alias-label-secondary)',
      },
      url: {
        margin: '0',
        fontSize: '12px',
        color: 'var(--dsw-alias-label-secondary)',
        overflowWrap: 'anywhere',
      },
      actions: {
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: '8px',
        marginTop: '4px',
      },
      button: buttonBase,
      primaryButton: {
        ...buttonBase,
        color: 'var(--dsw-alias-brand-primary)',
        borderColor: 'var(--dsw-alias-brand-primary)',
        background: 'var(--dsw-alias-bg-layer-1)',
      },
      details: {
        maxWidth: '100%',
        marginTop: '4px',
        textAlign: 'left',
        color: 'var(--dsw-alias-label-secondary)',
        fontSize: '12px',
        lineHeight: '1.5',
      },
      summary: {
        cursor: 'pointer',
      },
      raw: {
        margin: '6px 0 0',
        color: 'var(--dsw-alias-label-secondary)',
        fontSize: '11px',
        lineHeight: '1.5',
        wordBreak: 'break-word',
        whiteSpace: 'pre-wrap',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      },
    };

    function browserTabAvailable(ctx) {
      const tabs = ctx.get('sidebarRightTabs');
      return Boolean(tabs && typeof tabs.get === 'function' && tabs.get('browser') !== undefined);
    }

    function classifyError(error) {
      const raw = error instanceof Error ? error.message : String(error || '');
      if (/no session surface is mounted/i.test(raw)) return { kind: 'noSession', raw };
      if (/no tab type is registered/i.test(raw)) return { kind: 'browserMissing', raw };
      return { kind: 'failed', raw };
    }

    function pause(ms) {
      return new Promise(resolve => setTimeout(resolve, ms));
    }

    async function launchBoard(ctx) {
      if (!browserTabAvailable(ctx)) {
        return {
          ok: false,
          error: { kind: 'browserMissing', raw: 'sidebarRightTabs has no "browser" tab type' },
        };
      }

      const active = ctx.layout.panelInfo.getSnapshot().activePanelId;
      if (active !== null && active !== PANEL_ID) return { ok: false, cancelled: true };

      const leftLauncher = active === PANEL_ID;
      if (leftLauncher) {
        try {
          ctx.layout.selectPanel(null);
        } catch (error) {
          return { ok: false, error: classifyError(error) };
        }
      }

      let lastError = null;
      for (let attempt = 0; attempt < 24; attempt += 1) {
        if (attempt > 0) await pause(attempt <= 3 ? 16 : attempt <= 8 ? 40 : 80);
        // Waiting lets the Conversation mount and adopt its Session store before
        // sidebarRight can accept a new tab. A user who navigated away wins.
        if (ctx.layout.panelInfo.getSnapshot().activePanelId !== null) {
          return { ok: false, cancelled: true };
        }
        try {
          ctx.sidebarRight.openTab('browser', { params: { url: BOARD_URL } });
          try {
            ctx.sidebarRight.enterFullscreen();
          } catch {
            // The browser tab is already open; fullscreen can still be toggled by the user.
          }
          return { ok: true };
        } catch (error) {
          lastError = error;
          if (classifyError(error).kind !== 'noSession') break;
        }
      }

      const failure = classifyError(lastError || new Error('sidebarRight: no session surface is mounted'));
      if (leftLauncher && ctx.layout.panelInfo.getSnapshot().activePanelId === null) {
        restoreFailure = failure;
        restorePanel = true;
        try {
          ctx.layout.selectPanel(PANEL_ID);
        } catch {
          restorePanel = false;
        }
      }
      return { ok: false, error: failure };
    }

    function tryOpenBoard(ctx) {
      if (launchInFlight !== null) return launchInFlight;
      const run = launchBoard(ctx).finally(() => {
        if (launchInFlight === run) launchInFlight = null;
      });
      launchInFlight = run;
      return run;
    }

    function Launcher({ ctx }) {
      const { t } = useLocale();
      const [error, setError] = useState(() => (restorePanel ? restoreFailure : null));
      const [busy, setBusy] = useState(false);
      const started = useRef(false);
      const alive = useRef(true);

      useEffect(() => {
        alive.current = true;
        return () => {
          alive.current = false;
        };
      }, []);

      useEffect(() => {
        if (started.current) return;
        started.current = true;
        if (restorePanel) {
          restorePanel = false;
          restoreFailure = null;
          return;
        }
        setBusy(true);
        Promise.resolve(tryOpenBoard(ctx)).then((result) => {
          if (!alive.current) return;
          setBusy(false);
          if (!result.ok && !result.cancelled) setError(result.error);
        }).catch((failure) => {
          if (!alive.current) return;
          setBusy(false);
          setError(classifyError(failure));
        });
      }, [ctx]);

      const retry = useCallback(() => {
        if (busy) return;
        setError(null);
        setBusy(true);
        Promise.resolve(tryOpenBoard(ctx)).then((result) => {
          if (!alive.current) return;
          setBusy(false);
          if (!result.ok && !result.cancelled) setError(result.error);
        }).catch((failure) => {
          if (!alive.current) return;
          setBusy(false);
          setError(classifyError(failure));
        });
      }, [busy, ctx]);

      const openInSystemBrowser = useCallback(() => {
        window.open(BOARD_URL, '_blank', 'noopener,noreferrer');
      }, []);

      if (error) {
        return h('div', { style: styles.root },
          h('div', { style: styles.card, role: 'alert' },
            h('div', { style: styles.icon }, h(PanelIcon, { size: 24 })),
            h('p', { style: styles.title }, t(`launch.${error.kind}Title`)),
            h('p', { style: styles.text }, t(`launch.${error.kind}Detail`)),
            h('p', { style: styles.url }, BOARD_URL),
            h('div', { style: styles.actions },
              h('button', { type: 'button', style: styles.primaryButton, onClick: retry }, t('launch.retry')),
              h('button', { type: 'button', style: styles.button, onClick: openInSystemBrowser }, t('launch.openInBrowser')),
            ),
            error.raw
              ? h('details', { style: styles.details },
                h('summary', { style: styles.summary }, t('launch.details')),
                h('p', { style: styles.raw }, error.raw),
              )
              : null,
          ),
        );
      }

      return h('div', { style: styles.root },
        h('div', { style: styles.card, role: 'status', 'aria-live': 'polite' },
          h('div', { style: styles.icon }, h(PanelIcon, { size: 24 })),
          h('p', { style: styles.title }, t('launch.loading')),
          h('p', { style: styles.text }, t('launch.loadingHint')),
          h('p', { style: styles.url }, BOARD_URL),
        ),
      );
    }

    return {
      inject: ['slots', 'locale', 'layout', 'sidebarRight'],
      apply(ctx) {
        ctx.effect(
          () => ctx.locale.register(NS, { zh: ZH, en: EN }),
          'dsh-ipo-board: dictionaries',
        );
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: ORDER,
          label: () => ctx.locale.bind(NS)('panel.label'),
        }, function IpoBoardIconEntry(props) {
          return h(LocaleProvider, { localeCtx: ctx },
            h(PanelIcon, { size: props && props.size, active: props && props.active }),
          );
        }));
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
        }, function IpoBoardLauncherEntry() {
          return h(LocaleProvider, { localeCtx: ctx }, h(Launcher, { ctx }));
        }));
      },
    };
  },
});
