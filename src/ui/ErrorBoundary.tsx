import { Component, type ErrorInfo, type ReactNode } from 'react';
import { I18nContext } from '../i18n/context';
import { sendError } from '../report/sendError';
import { Button } from './Button';
import styles from './ErrorBoundary.module.css';

/**
 * A screen that fails says so and leads home, instead of leaving a blank page. A class, because
 * React offers this only through the class lifecycle.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  static contextType = I18nContext;
  declare context: React.ContextType<typeof I18nContext>;
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unexpected render error:', error, info.componentStack);
    sendError(error, true);
  }

  goHome = () => {
    window.location.hash = '#/';
    this.setState({ failed: false });
  };

  render() {
    if (!this.state.failed) return this.props.children;
    const { t } = this.context;
    return (
      <main className={styles.page}>
        <h1>{t.crash.title}</h1>
        <p>{t.crash.text}</p>
        <Button variant="primary" onClick={this.goHome}>
          {t.crash.home}
        </Button>
      </main>
    );
  }
}
