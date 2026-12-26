import { useState } from 'react';

const Contact = () => {
  const [submitted, setSubmitted] = useState(false);

  // There is no mail server, so hand the message to the visitor's email app.
  const handleSubmit = (e) => {
    e.preventDefault();
    const { name, email, message } = Object.fromEntries(new FormData(e.target));
    const body = encodeURIComponent(`${message}\n\n${name} (${email})`);
    window.location.href = `mailto:mehra11aarti@gmail.com?subject=TaskMaster%20enquiry&body=${body}`;
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="container" style={{ textAlign: 'center' }}>
        <h2>Almost done</h2>
        <p>Your email app should have opened. Press send there to deliver your message.</p>
        <button onClick={() => setSubmitted(false)}>Send another message</button>
      </div>
    );
  }

  return (
    <div className="container">
      <div style={{ maxWidth: '600px', margin: 'auto' }}>
        <h2>Contact Us</h2>
        <p>Have questions about TaskMaster? We'd love to hear from you.</p>
        
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '15px' }}>
            <label>Full Name</label>
            <input name="name" type="text" placeholder="John Doe" required />
          </div>
          
          <div style={{ marginBottom: '15px' }}>
            <label>Email Address</label>
            <input name="email" type="email" placeholder="john@example.com" required />
          </div>
          
          <div style={{ marginBottom: '15px' }}>
            <label>Message</label>
            <textarea 
              name="message"
              rows="5" 
              placeholder="How can we help you?" 
              style={{
                width: '100%', 
                padding: '10px', 
                borderRadius: '5px', 
                border: '1px solid #ddd',
                fontFamily: 'inherit'
              }}
              required
            ></textarea>
          </div>
          
          <button type="submit" style={{ width: '100%' }}>Send Message</button>
        </form>
      </div>
    </div>
  );
};

export default Contact;