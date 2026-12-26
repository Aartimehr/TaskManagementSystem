import { useState } from 'react';

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const Calendar = ({ items, selected, onSelect }) => {
  const [month, setMonth] = useState(() => new Date(selected.getFullYear(), selected.getMonth(), 1));
  const year = month.getFullYear();
  const index = month.getMonth();
  const blanks = (month.getDay() + 6) % 7; // weeks start on Monday
  const length = new Date(year, index + 1, 0).getDate();
  const move = (step) => setMonth(new Date(year, index + step, 1));
  const today = new Date();

  return (
    <section className="panel" aria-label="Calendar">
      <div className="row">
        <h3>{month.toLocaleDateString([], { month: 'long', year: 'numeric' })}</h3>
        <div className="actions">
          <button className="btn ghost" aria-label="Previous month" onClick={() => move(-1)}>‹</button>
          <button className="btn ghost" onClick={() => { setMonth(new Date(today.getFullYear(), today.getMonth(), 1)); onSelect(today); }}>Today</button>
          <button className="btn ghost" aria-label="Next month" onClick={() => move(1)}>›</button>
        </div>
      </div>
      <div className="calendar">
        {weekdays.map((d) => <span key={d} className="weekday">{d}</span>)}
        {Array.from({ length: blanks }, (_, i) => <span key={`blank-${i}`} />)}
        {Array.from({ length }, (_, i) => {
          const date = new Date(year, index, i + 1);
          const day = items.filter((item) => item.at.toDateString() === date.toDateString());
          const classes = ['day'];
          if (date.toDateString() === today.toDateString()) classes.push('today');
          if (date.toDateString() === selected.toDateString()) classes.push('selected');
          return (
            <button key={i} className={classes.join(' ')} onClick={() => onSelect(date)}
              aria-label={`${date.toDateString()}, ${day.length} items`} aria-pressed={date.toDateString() === selected.toDateString()}>
              {i + 1}
              <span className="dots">
                {day.slice(0, 3).map((item) => <span key={item.key} className={`dot ${item.type}`} />)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default Calendar;
