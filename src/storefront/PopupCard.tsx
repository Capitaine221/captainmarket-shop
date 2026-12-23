import "./popup.css";

export type PopupKind = "PROMO" | "UPDATE";
export type PopupItem = {
  /** Changes whenever the pop-up is edited, so an edited one shows again. */
  key: string;
  kind: PopupKind;
  title: string;
  message: string;
  linkUrl: string | null;
  linkLabel: string | null;
};

/** What a pop-up looks like. Shared by the storefront and the admin preview. */
export default function PopupCard({ item, onClose, titleId }: { item: Omit<PopupItem, "key">; onClose?: () => void; titleId?: string }) {
  const external = !!item.linkUrl && !item.linkUrl.startsWith("/");
  return (
    <div className="pop-card" data-kind={item.kind}>
      <button type="button" className="pop-x" aria-label="Close" onClick={onClose}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
      </button>
      {item.kind === "UPDATE" && <p className="pop-tag">Site update</p>}
      <h2 id={titleId}>{item.title}</h2>
      <p className="pop-text">{item.message}</p>
      {item.linkUrl && (
        <a href={item.linkUrl} className="pop-go" onClick={onClose} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          {item.linkLabel || "See more"}
        </a>
      )}
    </div>
  );
}
