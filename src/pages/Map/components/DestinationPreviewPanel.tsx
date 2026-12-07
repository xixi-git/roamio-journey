import { useState, type FormEvent } from 'react';
import { CalendarDays, Check, Clock3, Copy, Edit3, MessageCircle, Send, X } from 'lucide-react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import type { TripPlan } from '@/features/trips/types';
import TripPlanContent from '@/features/trips/components/TripPlanContent';

type TripStatus = 'visited' | 'ongoing' | 'planned';

type DestinationPreviewPanelProps = {
  plan: TripPlan;
  status: TripStatus;
  onClose: () => void;
  onSaveReflection: (body: string) => void;
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${value}T12:00:00`));
}

export default function DestinationPreviewPanel({ plan, status, onClose, onSaveReflection }: DestinationPreviewPanelProps) {
  const [reflection, setReflection] = useState('');

  const saveReflection = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reflection.trim()) return;
    onSaveReflection(reflection.trim());
    setReflection('');
  };

  const copyPlanLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/trips/${plan.id}`);
      toast.success('Trip link copied');
    } catch {
      toast.error('Could not copy the trip link');
    }
  };

  const isVisited = status !== 'visited';

  return (
    <div className="map-preview-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={`destination-preview-panel${isVisited?' is-visited':''}`} role="dialog" aria-modal="true" aria-label={`${plan.city} trip preview`}>
        <div className="destination-preview-plan">
          <div className="destination-preview-toolbar">
            <span className={`map-trip-status ${status}`}>{status === 'visited' ? 'Visited' : status === 'ongoing' ? 'In progress' : 'Planned'}</span>
            <div>
              <button className="destination-preview-share" type="button" onClick={copyPlanLink}><Copy />Share</button>
              { status !== 'visited' && <Link className="destination-preview-edit" to={`/trips/${plan.id}/edit`}><Edit3 />Edit trip</Link> }
              <button className="destination-preview-close" type="button" onClick={onClose} aria-label="Close trip preview"><X /></button>
            </div>
          </div>
          <div className="destination-preview-plan-scroll"><TripPlanContent plan={plan} /></div>
        </div>

        { !isVisited && <aside className="destination-preview-memories">
          <header className="destination-memory-header">
            <span><MessageCircle /> TRIP MEMORIES</span>
            <h2>{plan.city}</h2>
            <p><CalendarDays />{formatDate(plan.start)} – {formatDate(plan.end)}<i /><Clock3 />{plan.country}</p>
          </header>
          <div className="destination-memory-list">
            {(plan.reflections ?? []).length
              ? plan.reflections!.map((item) => <article className="destination-memory" key={item.id}><p>{item.body}</p><time dateTime={item.createdAt}>{new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(item.createdAt))}</time></article>)
              : <p className="destination-memory-empty">Nothing saved here yet. Add a thought you want to keep.</p>}
          </div>
          
            <form className="destination-memory-form" onSubmit={saveReflection}>
              <label htmlFor={`trip-reflection-${plan.id}`}>Add a thought</label>
              <textarea id={`trip-reflection-${plan.id}`} value={reflection} onChange={(event) => setReflection(event.target.value)} maxLength={2000} placeholder="What do you want to remember?" rows={4} />
              <div><span>{reflection.length}/2000</span><button type="submit" disabled={!reflection.trim()}><Send />Save memory</button></div>
            </form>
          
        </aside> }
      </section>
    </div>
  );
}
