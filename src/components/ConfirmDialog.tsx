export function ConfirmDialog(props: {
  title: string;
  message?: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
      <div className="animate-fade absolute inset-0 bg-[#1a0f05]/50" onClick={props.onCancel} />
      <div role="alertdialog" className="card-3d rise relative w-full max-w-xs p-5">
        <h3 className="text-xl font-semibold">{props.title}</h3>
        {props.message && <p className="mt-1 text-sm text-muted">{props.message}</p>}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button onClick={props.onCancel} className="btn-3d min-h-11 rounded-2xl bg-card font-semibold">
            Cancel
          </button>
          <button onClick={props.onConfirm} className="btn-primary min-h-11 rounded-2xl font-bold">
            {props.confirmLabel ?? 'OK'}
          </button>
        </div>
      </div>
    </div>
  );
}
