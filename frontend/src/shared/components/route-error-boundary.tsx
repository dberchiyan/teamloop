import { Component, type ReactNode } from 'react';

import { ErrorState } from './error-state';

interface RouteErrorBoundaryProps {
  readonly children: ReactNode;
}

interface RouteErrorBoundaryState {
  readonly hasError: boolean;
}

/** ARCH-34: Route-level React ErrorBoundary preventing whole-app crashes. */
export class RouteErrorBoundary extends Component<RouteErrorBoundaryProps, RouteErrorBoundaryState> {
  public override state: RouteErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): RouteErrorBoundaryState {
    return { hasError: true };
  }

  public override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="mx-auto max-w-md py-16">
          <ErrorState
            onRetry={() => {
              this.setState({ hasError: false });
            }}
          />
        </div>
      );
    }
    return this.props.children;
  }
}
