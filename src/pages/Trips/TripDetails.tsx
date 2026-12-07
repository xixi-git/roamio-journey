import { useEffect, useState } from 'react';
import { ArrowLeft, Edit3, Trash2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { readTripPlans, writeTripPlans } from '@/features/trips/storage';
import TripPlanContent from '@/features/trips/components/TripPlanContent';
import type { TripPlan } from '@/features/trips/types';
import './trips.css';

export default function TripDetails() {
  const { planId } = useParams();
  const navigate = useNavigate();
  const [plan, setPlan] = useState<TripPlan | null>(() => readTripPlans().find((item) => item.id === planId) ?? null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setPlan(readTripPlans().find((item) => item.id === planId) ?? null);
  }, [planId]);

  const removePlan = () => {
    if (!plan) return;
    if (!writeTripPlans(readTripPlans().filter((item) => item.id !== plan.id))) {
      toast.error('Every trip needs a confirmed city and map coordinates before it can be saved.');
      return;
    }
    navigate('/trips');
  };

  if (!plan) {
    return <div className="trip-page"><div className="trip-empty"><h1>Trip not found</h1><p>This plan may have been removed.</p><Link className="trip-button" to="/trips">Back to My Trips</Link></div></div>;
  }

  return (
    <div className="trip-page trip-detail-page">
      <div className="trip-page-inner">
        <div className="trip-detail-toolbar"><Link className="trip-back" to="/trips"><ArrowLeft />My Trips</Link><div className="trip-detail-actions"><button className="trip-outline-button danger" type="button" onClick={() => setConfirmDelete(true)}><Trash2 />Delete</button><Link className="trip-button" to={`/trips/${plan.id}/edit`}><Edit3 />Edit trip</Link></div></div>
        <TripPlanContent plan={plan} />

        {confirmDelete && <div className="trip-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setConfirmDelete(false); }}><section className="trip-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="delete-title"><span className="trip-empty-icon"><Trash2 /></span><h2 id="delete-title">Delete this trip?</h2><p>The plan and its itinerary will be removed from My Trips.</p><div><button className="trip-cancel" type="button" onClick={() => setConfirmDelete(false)}>Keep trip</button><button className="trip-delete-button" type="button" onClick={removePlan}>Delete trip</button></div></section></div>}
      </div>
    </div>
  );
}
