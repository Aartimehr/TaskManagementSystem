import { useState } from 'react';

/** Lets the user send a link themselves, for when the app has no email settings. */
const ShareLinks = ({ link, to, subject, message }) => {
  const [copied, setCopied] = useState(false);
  const mail = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`${message}\n\n${link}`)}`;

  return (
    <div className="row">
      <input className="grow" readOnly aria-label="Link" value={link} onFocus={(e) => e.target.select()} />
      <button type="button" className="btn ghost" onClick={() => navigator.clipboard.writeText(link).then(() => setCopied(true))}>
        {copied ? 'Copied' : 'Copy'}
      </button>
      <a className="btn" href={mail}>Email it</a>
    </div>
  );
};

export default ShareLinks;
