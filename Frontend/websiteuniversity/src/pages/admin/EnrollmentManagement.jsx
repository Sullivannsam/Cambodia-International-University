import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Search, Loader2, CheckCircle2, XCircle, PenLine
} from "lucide-react";
import { getEnrollments, getEnrollment, updateEnrollmentStatus } from "../../services/endpoints";
import { useLanguage } from "../../context/LanguageContext";

const STATUS_META = {
  PENDING: { bg: "#FDF0D9", color: "#9A6B00", labelKey: "Pending" },
  DRAFT: { bg: "#EEEEEE", color: "#64748B", labelKey: "Draft" },
  APPROVED: { bg: "#E3F0E7", color: "#1E7A4E", labelKey: "Approved" },
  REJECTED: { bg: "#FBE3E0", color: "#D2483C", labelKey: "Rejected" },
};

const majorLabel = (e) => (e && (e.field || e.major || e.course)) ? (e.field || e.major || e.course) : "—";

export default function EnrollmentManagement({ onPendingChange }) {
  const { t } = useLanguage();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("PENDING");
  const [selected, setSelected] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectComment, setRejectComment] = useState("");
  const [rejectSubmitting, setRejectSubmitting] = useState(false);
  const [draftOpen, setDraftOpen] = useState(false);
  const [draftQuery, setDraftQuery] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getEnrollments();
      const arr = Array.isArray(data) ? data : Array.isArray(data.enrollments) ? data.enrollments : [];
      setList(arr);
      onPendingChange?.(arr.filter(e => e.status === "PENDING").length);
    } catch {
      setList([]);
      onPendingChange?.(0);
      setError(t("Failed to load enrollments. Make sure the backend server is running."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const modalOpen = draftOpen || !!selected || !!rejectTarget;
  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    const appEl = document.querySelector(".app");
    if (modalOpen) {
      root.style.overflow = "hidden";
      body.style.overflow = "hidden";
      if (appEl) appEl.classList.add("em-overlay-open");
    } else {
      root.style.overflow = "";
      body.style.overflow = "";
      if (appEl) appEl.classList.remove("em-overlay-open");
    }
    return () => {
      root.style.overflow = "";
      body.style.overflow = "";
      if (appEl) appEl.classList.remove("em-overlay-open");
    };
  }, [modalOpen]);

  const runAction = async (item, status, comment) => {
    setNotice("");
    setError("");
    try {
      const res = await updateEnrollmentStatus(item.id, status, comment);
      if (res && res.error) {
        setError(res.message || t("Could not update this application."));
        return;
      }
    } catch (err) {
      setError(err?.message || t("Could not update this application."));
      return;
    }
    const next = list.map(e => e.id === item.id ? { ...e, status } : e);
    setList(next);
    setSelected(s => s && s.id === item.id ? { ...s, status } : s);
    onPendingChange?.(next.filter(e => e.status === "PENDING").length);
    const verb = { APPROVED: t("approved"), REJECTED: t("rejected"), DRAFT: t("moved to draft") }[status] || status;
    setNotice(`${t("Enrollment for")} ${item.name} ${verb}${t(".")}`);
    setSelected(null);
  };

  const requestReject = (item, to) => {
    setRejectTarget({ item, to });
    setRejectComment("");
  };

  const confirmReject = async () => {
    if (!rejectTarget || !rejectComment.trim()) return;
    setRejectSubmitting(true);
    const target = rejectTarget.to || "DRAFT";
    if (rejectTarget.batch) {
      const items = rejectTarget.items;
      await Promise.all(items.map(e => updateEnrollmentStatus(e.id, target, rejectComment.trim()).catch(() => {})));
      const next = list.map(e => items.some(x => x.id === e.id) ? { ...e, status: target } : e);
      setList(next);
      onPendingChange?.(next.filter(e => e.status === "PENDING").length);
      setNotice(`${t("Batch")} ${t("moved to draft")} ${items.length} ${t("pending enrollment(s).")}`);
    } else {
      await runAction(rejectTarget.item, target, rejectComment.trim());
    }
    setRejectSubmitting(false);
    setRejectTarget(null);
    setRejectComment("");
  };

  const batchMoveToDraft = async () => {
    setError("");
    setNotice("");
    const pending = list.filter(e => e.status === "PENDING");
    if (!pending.length) return;
    try {
      await Promise.all(pending.map(e => updateEnrollmentStatus(e.id, "DRAFT").then(r => {
        if (r && r.error) throw new Error(r.message || "Error");
      })));
      const ids = new Set(pending.map(e => e.id));
      const next = list.map(e => ids.has(e.id) ? { ...e, status: "DRAFT" } : e);
      setList(next);
      onPendingChange?.(next.filter(e => e.status === "PENDING").length);
      setNotice(`${t("Batch")} ${t("moved to draft")} ${pending.length} ${t("pending enrollment(s).")}`);
    } catch (err) {
      setError(err?.message || t("Could not update this application."));
    }
  };

  const batchMoveAllRejectedToDraft = async () => {
    setError("");
    setNotice("");
    const rejected = list.filter(e => e.status === "REJECTED");
    if (!rejected.length) return;
    try {
      await Promise.all(rejected.map(e => updateEnrollmentStatus(e.id, "DRAFT").then(r => {
        if (r && r.error) throw new Error(r.message || "Error");
      })));
      const ids = new Set(rejected.map(e => e.id));
      const next = list.map(e => ids.has(e.id) ? { ...e, status: "DRAFT" } : e);
      setList(next);
      onPendingChange?.(next.filter(e => e.status === "PENDING").length);
      setNotice(`${t("Batch")} ${t("moved to draft")} ${rejected.length} ${t("rejected enrollment(s).")}`);
    } catch (err) {
      setError(err?.message || t("Could not update this application."));
    }
  };

  const openDetail = async (row) => {
    setSelected(row);
    try {
      const detail = await getEnrollment(row.id);
      if (detail && typeof detail === "object") setSelected(detail);
    } catch {
      /* fall back to the list row */
    }
  };

  const filtered = list.filter(e => {
    const q = query.trim().toLowerCase();
    const qMatch = !q || [e.name, e.studentId, e.major, e.field, e.course, e.courseCode, e.degree, e.status]
      .filter(Boolean)
      .some(v => String(v).toLowerCase().includes(q));
    const sMatch = statusFilter === "ALL" || e.status === statusFilter;
    return qMatch && sMatch;
  });

  const badge = (s) => {
    const m = STATUS_META[s] || STATUS_META.PENDING;
    return { bg: m.bg, color: m.color, label: t(m.labelKey) };
  };

  const fmt = (n) => n >= 1000000 ? (n / 1000000).toFixed(n % 1000000 ? 1 : 0).replace(/\.0$/, "") + "M" : n >= 1000 ? (n / 1000).toFixed(n % 1000 ? 1 : 0).replace(/\.0$/, "") + "K" : String(n);
  const countBy = (s) => list.filter(e => e.status === s).length;

  const pendingCount = list.filter(e => e.status === "PENDING").length;

  const draftQueryL = draftQuery.trim().toLowerCase();
  const draftItems = list.filter(e => (e.status === "DRAFT" || e.status === "REJECTED") && (!draftQueryL || [e.name, e.studentId, e.major, e.field, e.course, e.courseCode, e.degree]
    .filter(Boolean)
    .some(v => String(v).toLowerCase().includes(draftQueryL))));

  return (
    <div className="em-wrap">
      <style>{`
        .em-wrap { font-family: 'Inter', system-ui, sans-serif; }
        .em-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 18px; }
        .em-title { font-size: 18px; font-weight: 800; color: #182644; }
        .em-search { display: flex; align-items: center; gap: 8px; background: #F6F4EF; border: 1px solid #E5E7EB; border-radius: 10px; padding: 9px 14px; color: #9CA3AF; }
        .em-search input { border: none; outline: none; background: none; font-size: 13px; width: 220px; color: #1F2430; }
        .em-stats { display: flex; gap: 14px; margin-bottom: 18px; flex-wrap: wrap; }
        .em-stat { background: #fff; border: 1px solid #ECE6DC; border-radius: 12px; padding: 12px 20px; box-shadow: 0 2px 10px rgba(24,38,68,0.05); }
        .em-stat-value { font-size: 22px; font-weight: 800; color: #182644; }
        .em-stat-label { font-size: 12px; color: #9A8F80; }
        .em-table { width: 100%; border-collapse: collapse; background: #fff; border-radius: 14px; overflow: hidden; box-shadow: 0 4px 16px rgba(24,38,68,0.06); font-size: 13px; min-width: 640px; }
        .em-table th { text-align: left; background: #F6F4EF; color: #3E5EDB; padding: 12px 16px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; }
        .em-table td { padding: 12px 16px; border-top: 1px solid #F0EEE9; }
        .em-badge { display: inline-block; font-size: 11.5px; font-weight: 700; padding: 3px 12px; border-radius: 999px; }
        .em-batch {
          display: inline-flex; align-items: center; gap: 6px; border: none; cursor: pointer;
          border-radius: 8px; padding: 8px 14px; font-size: 12.5px; font-weight: 700;
          background: #E3F0E7; color: #1E7A4E;
        }
        .em-batch-danger { background: #FBE3E0; color: #D2483C; }
        .em-btn { display: inline-flex; align-items: center; gap: 6px; border: none; cursor: pointer; border-radius: 8px; padding: 7px 12px; font-size: 12px; font-weight: 700; }
        .em-btn-reject { background: #FBE3E0; color: #D2483C; }
        .em-btn-approve { background: #E3F0E7; color: #1E7A4E; }
        .em-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .em-actions { display: flex; gap: 8px; }
        .em-banner { background: #E3F0E7; border: 1px solid #2E9E6C; color: #1E7A4E; border-radius: 10px; padding: 12px 16px; font-size: 13px; margin-bottom: 16px; font-weight: 600; }
        .em-error { background: #FBE3E0; border: 1px solid #E0665A; color: #D2483C; border-radius: 10px; padding: 12px 16px; font-size: 13px; margin-bottom: 16px; }
        .em-empty { text-align: center; padding: 40px; color: #9CA3AF; font-size: 13.5px; background: #fff; border-radius: 14px; }
        .em-modal-backdrop { position: fixed; inset: 0; background: rgba(15,23,42,0.2); display: flex; align-items: center; justify-content: center; padding: 20px; z-index: 10000; overflow: hidden; touch-action: none; overscroll-behavior: contain; animation: emFade .25s ease; }
        .em-modal { background: #fff; border-radius: 18px; max-width: 620px; width: 100%; max-height: 88vh; overflow: auto; box-shadow: 0 25px 70px rgba(15,23,42,0.4); animation: emPop .3s cubic-bezier(0.4, 0, 0.2, 1); }
        .em-modal-head { position: relative; padding: 26px 24px 24px; background: linear-gradient(135deg,#3E5EDB,#6C8CFF); color: #fff; display: flex; align-items: center; gap: 14px; }
        .em-avatar { width: 54px; height: 54px; border-radius: 15px; background: rgba(255,255,255,0.22); border: 1px solid rgba(255,255,255,0.35); display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 800; color: #fff; letter-spacing: 0.5px; flex-shrink: 0; }
        .em-hero { flex: 1; min-width: 0; }
        .em-hero-name { font-size: 18px; font-weight: 800; color: #fff; margin-bottom: 3px; }
        .em-hero-sub { font-size: 12.5px; color: rgba(255,255,255,0.82); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .em-hero-badge { font-size: 11px; font-weight: 800; padding: 5px 14px; border-radius: 999px; background: #fff; box-shadow: 0 2px 8px rgba(0,0,0,0.12); flex-shrink: 0; }
        .em-modal-close { position: absolute; top: 14px; right: 16px; border: none; background: rgba(255,255,255,0.18); color: #fff; width: 30px; height: 30px; border-radius: 50%; font-size: 16px; line-height: 1; cursor: pointer; }
        .em-modal-close:hover { background: rgba(255,255,255,0.32); }
        .em-body { padding: 4px 0 8px; }
        .em-section { padding: 16px 24px 6px; }
        .em-section + .em-section { border-top: 1px solid #F0EEE9; }
        .em-section-title { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #9A8F80; margin-bottom: 10px; }
        .em-fields { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .em-field { background: #F9FAFB; border: 1px solid #F0EEE9; border-radius: 12px; padding: 10px 14px; }
        .em-field-label { font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.06em; color: #9A8F80; font-weight: 700; margin-bottom: 4px; }
        .em-field-value { font-size: 14px; color: #1F2430; font-weight: 600; word-break: break-word; }
        .em-doc-grid { display: flex; gap: 12px; flex-wrap: wrap; }
        .em-doc { flex: 1 1 120px; max-width: 150px; display: inline-flex; flex-direction: column; gap: 6px; text-decoration: none; background: #F9FAFB; border: 1px solid #F0EEE9; border-radius: 12px; padding: 8px; }
        .em-doc img { width: 100%; height: 110px; object-fit: cover; border-radius: 8px; }
        .em-doc span { font-size: 11px; font-weight: 700; color: #1F2430; text-align: center; }
        .em-doc-empty { min-height: 110px; justify-content: center; align-items: center; border-style: dashed; background: #FDFDFC; }
        .em-doc-ph { font-size: 11px; font-weight: 600; color: #9CA3AF; text-align: center; }
        .em-modal-actions { display: flex; gap: 10px; padding: 18px 24px 22px; justify-content: flex-end; border-top: 1px solid #F0EEE9; }
        .em-approve, .em-reject { display: inline-flex; align-items: center; gap: 6px; border: none; cursor: pointer; border-radius: 10px; padding: 10px 18px; font-size: 13px; font-weight: 700; color: #fff; transition: filter 0.15s; }
        .em-approve { background: linear-gradient(135deg,#2E9E6C,#1E7A4E); }
        .em-reject { background: linear-gradient(135deg,#E0665A,#D2483C); }
        .em-approve:hover, .em-reject:hover { filter: brightness(1.06); }
        .em-approve:disabled, .em-reject:disabled { opacity: 0.45; cursor: not-allowed; filter: none; }
        @media (max-width: 640px) { .em-search { width: 100%; } .em-search input { width: 100%; } .em-modal-head { padding: 22px 18px 20px; } .em-section { padding: 14px 18px 4px; } .em-modal-actions { padding: 16px 18px 20px; } .em-fields { grid-template-columns: 1fr; } }
      `}</style>

      <div className="em-head">
        <div className="em-title">{t("Enrollment Requests")}</div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <div className="em-search"><Search size={15} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder={t("Search by name, ID, major...")} /></div>
          <button className="em-batch em-batch-draft" onClick={() => setDraftOpen(true)}>
            <PenLine size={14} /> {t("Draft")} ({fmt(countBy("DRAFT"))})
          </button>
          {pendingCount > 0 && (
            <>
              <button className="em-batch" onClick={batchMoveToDraft}><CheckCircle2 size={14} /> {t("Approve all")} ({fmt(pendingCount)})</button>
              <button className="em-batch em-batch-danger" onClick={() => setRejectTarget({ batch: true, items: list.filter(e => e.status === "PENDING"), to: "REJECTED" })}><XCircle size={14} /> {t("Reject all")} ({fmt(pendingCount)})</button>
            </>
          )}
          {countBy("REJECTED") > 0 && (
            <button className="em-batch em-batch-draft" onClick={batchMoveAllRejectedToDraft}><PenLine size={14} /> {t("Draft all")} ({fmt(countBy("REJECTED"))})</button>
          )}
        </div>
      </div>

      <div className="em-stats">
        {[
          { key: "PENDING", value: pendingCount, label: t("Pending"), color: "#D69A1E" },
          { key: "DRAFT", value: countBy("DRAFT"), label: t("Draft"), color: "#64748B" },
          { key: "APPROVED", value: countBy("APPROVED"), label: t("Approved"), color: "#1E7A4E" },
          { key: "REJECTED", value: countBy("REJECTED"), label: t("Rejected"), color: "#D2483C" },
          { key: "ALL", value: list.length, label: t("Total") },
        ].map(s => (
          <button key={s.key} className={"em-stat" + (statusFilter === s.key ? " em-stat-active" : "")} onClick={() => setStatusFilter(s.key)}>
            <div className="em-stat-value" style={s.color ? { color: s.color } : undefined}>{fmt(s.value)}</div>
            <div className="em-stat-label">{s.label}</div>
          </button>
        ))}
      </div>

      {notice && <div className="em-banner">{notice}</div>}
      {error && <div className="em-error">{error}</div>}

      {loading ? (
        <div style={{ textAlign: "center", padding: 40 }}><Loader2 size={28} className="sp-spin" style={{ color: "#3E5EDB", animation: "emspin 1s linear infinite" }} /></div>
      ) : filtered.length ? (
        <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
<table className="em-table">
          <thead>
            <tr><th>{t("Student")}</th><th>{t("Major")}</th><th>{t("Degree")}</th><th>{t("Start")}</th><th>{t("Status")}</th><th>{t("Actions")}</th></tr>
          </thead>
          <tbody>
            {filtered.map(e => {
              const b = badge(e.status);
              return (
                <tr key={e.id} style={{ cursor: "pointer" }} onClick={() => openDetail(e)}>
                  <td style={{ fontWeight: 600, color: "#182644" }}>{e.name}</td>
                  <td>{majorLabel(e)}</td>
                  <td style={{ color: "#3E5EDB", fontWeight: 700 }}>{e.courseCode}</td>
                  <td>{e.date}</td>
                  <td><span className="em-badge" style={{ background: b.bg, color: b.color }}>{b.label}</span></td>
                  <td>
                    <div className="em-actions" onClick={(ev) => ev.stopPropagation()}>
                      {e.status === "REJECTED" ? (
                        <button className="em-btn" style={{ background: "#E3EFF7", color: "#2B5B8C" }} onClick={() => runAction(e, "DRAFT")}>
                          <PenLine size={13} /> {t("Draft")}
                        </button>
                      ) : (
                        <>
                          <button className="em-btn" style={{ background: "#E3F0E7", color: "#1E7A4E" }} disabled={e.status === "APPROVED" || e.status === "DRAFT"} onClick={() => runAction(e, "DRAFT")}>
                            <CheckCircle2 size={13} /> {t("Approve")}
                          </button>
                          <button className="em-btn" style={{ background: "#FBE3E0", color: "#D2483C" }} disabled={e.status === "REJECTED" || e.status === "DRAFT"} onClick={() => requestReject(e, "REJECTED")}>
                            <XCircle size={13} /> {t("Reject")}
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
</div>
      ) : (
        <div className="em-empty">{query ? `${t("No enrollments match your search.")} \"${query}\"` : t("No enrollments match your search.")}</div>
      )}

      {selected && (() => {
        const badgeStyle = badge(selected.status);
        const nameParts = [selected.lastNameEN, selected.firstNameEN].filter(Boolean);
        const initials = nameParts.map(p => p[0]).join("").slice(0, 2).toUpperCase() || "?";
        const personal = [
          ["Last Name (EN)", selected.lastNameEN], ["First Name (EN)", selected.firstNameEN],
          ["Last Name (KH)", selected.lastNameKH], ["First Name (KH)", selected.firstNameKH],
          ["Sex", selected.sex], ["Age", selected.age], ["Date of Birth", selected.birthDate],
          ["Nationality", selected.nationality], ["Place of Birth", selected.placeOfBirth],
        ].filter(([, v]) => (v ?? "") !== "");
        const contact = [
          ["Email", selected.email], ["Phone", selected.phone],
        ].filter(([, v]) => (v ?? "") !== "");
const program = [
          ["Major", majorLabel(selected)], ["Degree", selected.courseCode],
          ["Year", selected.year], ["Start Date", selected.startDate],
        ].filter(([, v]) => (v ?? "") !== "");
        const section = (title, items) => items.length ? (
          <div className="em-section" key={title}>
            <div className="em-section-title">{t(title)}</div>
            <div className="em-fields">
              {items.map(([k, v]) => (
                <div className="em-field" key={k}>
                  <div className="em-field-label">{t(k)}</div>
                  <div className="em-field-value">{v}</div>
                </div>
              ))}
            </div>
          </div>
        ) : null;
        const docItems = [
          ["Khmer National ID", "khmerNationalIdFile"],
          ["Photo", "photoFile"],
          ["BacII Certificate", "bacIIPhotoFile"],
        ];
        const docSection = (
          <div className="em-section" key="Documents">
            <div className="em-section-title">{t("Documents")}</div>
            <div className="em-doc-grid">
              {docItems.map(([k, field]) => {
                const src = selected[field];
                return src ? (
                  <a className="em-doc" key={field} href={src} target="_blank" rel="noreferrer" title={t(k)}>
                    <img src={src} alt={k} />
                    <span>{t(k)}</span>
                  </a>
                ) : (
                  <div className="em-doc em-doc-empty" key={field}>
                    <div className="em-doc-ph">{t("Not uploaded")}</div>
                    <span>{t(k)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        );
        return createPortal(
          <div className="em-modal-backdrop" onClick={() => setSelected(null)}>
            <div className="em-modal" onClick={(ev) => ev.stopPropagation()}>
              <div className="em-modal-head">
                <div className="em-avatar">{initials}</div>
                <div className="em-hero">
                  <div className="em-hero-name">{nameParts.join(" ") || selected.name}</div>
                  <div className="em-hero-sub">{[majorLabel(selected), selected.courseCode].filter(Boolean).join(" · ")}</div>
                </div>
                <span className="em-hero-badge" style={{ color: badgeStyle.color }}>{badgeStyle.label}</span>
                <button className="em-modal-close" onClick={() => setSelected(null)}>×</button>
              </div>
              <div className="em-body">
                {selected.status === "REJECTED" && selected.rejectComment && (
                  <div className="em-section">
                    <div className="em-section-title">{t("Rejection Reason")}</div>
                    <div style={{ background: "#FBE3E0", border: "1px solid rgba(210,72,60,0.3)", color: "#9A2E24", borderRadius: 12, padding: "12px 14px", fontSize: 13.5, lineHeight: 1.6 }}>
                      {selected.rejectComment}
                    </div>
                  </div>
                )}
                {section("Personal Information", personal)}
                {section("Contact", contact)}
                {section("Study Program", program)}
                {docSection}
              </div>
              {selected.status && (
                <div className="em-modal-actions">
                  <button className="em-approve" disabled={selected.status === "APPROVED" || selected.status === "DRAFT"} onClick={() => runAction(selected, "DRAFT")}>
                    <CheckCircle2 size={15} /> {t("Approve & Move to Draft")}
                  </button>
                  <button className="em-reject" disabled={selected.status === "REJECTED" || selected.status === "DRAFT"} onClick={() => requestReject(selected, "DRAFT")}>
                    <XCircle size={15} /> {t("Reject & Move to Draft")}
                  </button>
                </div>
              )}
            </div>
          </div>,
          document.body
        );
      })()}

      {rejectTarget && createPortal(
        <div className="em-modal-backdrop" onClick={() => !rejectSubmitting && setRejectTarget(null)}>
          <div className="em-reject-modal" onClick={(ev) => ev.stopPropagation()}>
            <div className="em-reject-title">
              <XCircle size={18} style={{ color: "#D2483C" }} />
              {rejectTarget.batch
                ? `${t("Reject")} ${rejectTarget.items.length} ${t("pending enrollment(s)")}`
                : `${t("Reject application for")} ${rejectTarget.item?.name ?? rejectTarget.name}`}
            </div>
            <p className="em-reject-sub">
              {t("Please explain what's missing or wrong so the applicant knows what to fix. This will be emailed to them, and they won't need to pay again when they resubmit.")}
            </p>
            <textarea
              className="em-reject-textarea"
              rows={4}
              placeholder={t("e.g. You are missing the photo, please provide us a photo and try fill the enrollment form again.")}
              value={rejectComment}
              onChange={(e) => setRejectComment(e.target.value)}
              disabled={rejectSubmitting}
              autoFocus
            />
            <div className="em-reject-actions">
              <button className="em-reject-cancel" disabled={rejectSubmitting} onClick={() => setRejectTarget(null)}>
                {t("Cancel")}
              </button>
              <button className="em-reject-confirm" disabled={rejectSubmitting || !rejectComment.trim()} onClick={confirmReject}>
                {rejectSubmitting ? <Loader2 size={15} className="em-reject-spin" /> : <XCircle size={15} />}
                {rejectSubmitting ? t("Rejecting...") : (rejectTarget.to === "REJECTED" ? t("Reject & Notify Applicant") : t("Move to Draft & Notify Applicant"))}
              </button>
            </div>
          </div>
        </div>,
          document.body
      )}

      {draftOpen && createPortal(
        <div className="em-draft-overlay" onClick={() => setDraftOpen(false)}>
          <div className="em-draft-modal" onClick={(ev) => ev.stopPropagation()}>
            <div className="em-draft-head">
              <div className="em-draft-title">
                <PenLine size={18} style={{ color: "#64748B" }} />
                {t("Draft Applications")} ({fmt(draftItems.length)})
              </div>
              <button className="em-draft-close" onClick={() => setDraftOpen(false)} aria-label={t("Close")}>×</button>
            </div>
            <div className="em-draft-search">
              <Search size={15} />
              <input value={draftQuery} onChange={e => setDraftQuery(e.target.value)} placeholder={t("Search by name, ID, major...")} />
            </div>
            <div className="em-draft-list">
              {draftItems.length ? draftItems.map(e => (
                  <div key={e.id} className="em-draft-row">
                    <div className="em-draft-info" onClick={() => openDetail(e)} style={{ cursor: "pointer" }}>
                      <div className="em-draft-name">{e.name}</div>
                      <div className="em-draft-sub">{majorLabel(e)} · {e.courseCode || e.degree || "—"}</div>
                    </div>
                    <div className="em-draft-actions">
                      {e.status === "REJECTED" ? (
                        <button className="em-btn em-btn-reject" style={{ background: "#FBE3E0", color: "#D2483C", display: "inline-flex", alignItems: "center", gap: 6 }} onClick={() => openDetail(e)}>
                          <XCircle size={13} /> {t("Reject")}
                        </button>
                      ) : (
                        <button className="em-btn em-btn-approve" style={{ background: "#E3F0E7", color: "#1E7A4E", display: "inline-flex", alignItems: "center", gap: 6 }} disabled={e.status === "APPROVED" || e.status === "DRAFT"} onClick={() => runAction(e, "DRAFT")}>
                          <CheckCircle2 size={13} /> {t("Approve")}
                        </button>
                      )}
                    </div>
                  </div>
                )) : (
                <div className="em-empty">{t("No draft applications.")}</div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      <style>{`
        @keyframes emspin { from { transform: rotate(0); } to { transform: rotate(360deg); } }
        .em-reject-modal { background: #fff; border-radius: 18px; max-width: 480px; width: 100%; padding: 24px; box-shadow: 0 25px 70px rgba(15,23,42,0.4); animation: emPop .3s cubic-bezier(0.4, 0, 0.2, 1); }
        .em-reject-title { display: flex; align-items: center; gap: 8px; font-size: 15.5px; font-weight: 800; color: #182644; margin-bottom: 8px; }
        .em-reject-sub { font-size: 12.5px; color: #6B7280; line-height: 1.6; margin: 0 0 14px; }
        .em-reject-textarea { width: 100%; border: 1px solid #E5E7EB; border-radius: 10px; padding: 12px 14px; font-size: 13.5px; font-family: inherit; resize: vertical; outline: none; color: #1F2430; }
        .em-reject-textarea:focus { border-color: #D2483C; }
        .em-reject-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 16px; }
        .em-reject-cancel { border: 1px solid #E5E7EB; background: #fff; color: #6B7280; border-radius: 10px; padding: 9px 18px; font-size: 13px; font-weight: 700; cursor: pointer; }
        .em-reject-confirm { display: inline-flex; align-items: center; gap: 6px; border: none; background: #D2483C; color: #fff; border-radius: 10px; padding: 9px 18px; font-size: 13px; font-weight: 700; cursor: pointer; }
        .em-reject-confirm:disabled, .em-reject-cancel:disabled { opacity: 0.6; cursor: not-allowed; }
        .em-reject-spin { animation: emspin 1s linear infinite; }
        .em-batch-draft { background: #EEEEEE; color: #64748B; }
        .em-stat { cursor: pointer; text-align: left; font-family: inherit; transition: border-color .15s, box-shadow .15s; }
        .em-stat:hover { border-color: #C7CDD9; }
        .em-stat-active { border-color: #3E5EDB !important; box-shadow: 0 0 0 2px rgba(62,94,219,0.18); }
        .em-draft-overlay { position: fixed; inset: 0; z-index: 9999; background: rgba(15,23,42,0.2); display: flex; align-items: center; justify-content: center; padding: 20px; overflow: hidden; touch-action: none; overscroll-behavior: contain; animation: emFade .25s ease; }
        .em-draft-modal { background: #fff; border-radius: 18px; width: min(92vw, 560px); height: min(88vh, 600px); display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 25px 70px rgba(15,23,42,0.4); animation: emPop .3s cubic-bezier(0.4, 0, 0.2, 1); }
        .em-draft-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 20px 22px 16px; border-bottom: 1px solid #F0EEE9; }
        .em-draft-title { display: flex; align-items: center; gap: 8px; font-size: 16px; font-weight: 800; color: #182644; }
        .em-draft-close { border: none; background: #F6F4EF; color: #6B7280; width: 30px; height: 30px; border-radius: 8px; font-size: 16px; line-height: 1; cursor: pointer; }
        .em-draft-close:hover { background: #ECE7DE; }
        .em-draft-search { display: flex; align-items: center; gap: 8px; background: #F6F4EF; border: 1px solid #E5E7EB; border-radius: 10px; padding: 9px 14px; margin: 14px 22px; color: #9CA3AF; }
        .em-draft-search input { border: none; outline: none; background: none; font-size: 13px; width: 100%; color: #1F2430; }
        .em-draft-list { overflow-y: auto; padding: 4px 22px 18px; display: flex; flex-direction: column; gap: 10px; }
        .em-draft-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 14px; border: 1px solid #ECE6DC; border-radius: 12px; background: #FEFEFC; }
        .em-draft-info { flex: 1; min-width: 0; }
        .em-draft-name { font-weight: 700; color: #182644; font-size: 14px; }
        .em-draft-sub { font-size: 12px; color: #7A8290; margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .app.em-overlay-open .main { filter: blur(5px); }
        @keyframes emFade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes emPop { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
      `}</style>
    </div>
  );
}
