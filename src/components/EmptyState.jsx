// EmptyState.jsx: centered box shown when a list has no items to display.
// Used by list pages (applications, services, deliveries, notifications, staff, citizens).

export function EmptyState({ title, text, action }) {
  return (
    <div className="card py-10 text-center">
      <h2 className="font-heading text-lg font-bold text-navy dark:text-white">{title}</h2>
      {text ? <p className="mx-auto mt-2 max-w-md text-sm text-muted">{text}</p> : null}
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}

export default EmptyState;
