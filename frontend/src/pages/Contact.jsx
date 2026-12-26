import { useState } from 'react';

const Contact = () => {
  const [opened, setOpened] = useState(false);

  // There is no mail server, so hand the message to the visitor's email app.
  const submit = (e) => {
    e.preventDefault();
    const { name, message } = Object.fromEntries(new FormData(e.target));
    const body = encodeURIComponent(`${message}\n\n${name}`);
    window.location.href = `mailto:mehra11aarti@gmail.com?subject=TaskMaster%20enquiry&body=${body}`;
    setOpened(true);
  };

  return (
    <form className="panel narrow" onSubmit={submit}>
      <h1>Contact</h1>
      {opened && <p className="success">Your email app should have opened. Press send there to deliver it.</p>}
      <label>Name<input name="name" required /></label>
      <label>Message<textarea name="message" rows={5} required /></label>
      <button className="btn">Write email</button>
    </form>
  );
};

export default Contact;
