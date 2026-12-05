// RootErrorBoundary.jsx: catches unexpected React crashes and shows a reload screen.
import { Component } from "react";
import ar from "../locales/ar";
import en from "../locales/en";

export default class RootErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    const dict = localStorage.getItem("fastid_lang") === "en" ? en : ar;

    return (
      <main className="flex min-h-screen items-center justify-center bg-page p-6">
        <div role="alert" className="card max-w-md text-center">
          <h1 className="font-heading text-xl font-bold text-navy dark:text-white">
            {dict["pages.errorBoundaryTitle"]}
          </h1>
          <p className="mt-2 text-sm text-muted">{dict["pages.errorBoundaryMessage"]}</p>
          <button type="button" onClick={() => window.location.reload()} className="btn-primary mt-5">
            {dict["buttons.reload"]}
          </button>
        </div>
      </main>
    );
  }
}
