import { useState, type SubmitEvent } from 'react';
import { ArrowUp, Bot, Check, MapPin, Sparkles, WandSparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import type { ItineraryDay, PlanInspiration, TripPlan } from '@/features/trips/types';
import { getDateRange } from '@/features/trips/dates';
import { createId } from '@/features/trips/ids';
import { readTripPlans, writeTripPlans } from '@/features/trips/storage';
import './ai-planner.css';

type Message = { role: 'assistant' | 'user'; text: string };
const initialMessages: Message[] = [{ role: 'assistant', text: '你好！我是你的旅行灵感助手。第一次去日本的话，我会先从京都开始：寺院、老街和日常生活的节奏都很适合慢慢认识这个国家。你更想体验文化、美食，还是自然风景？' }];
const inspirationSeeds = [
  ['place', '伏见稻荷大社', '清晨沿着千本鸟居往山上走，人少也更安静。'],
  ['place', '清水寺与二年坂', '从寺院一路散步到老街，安排在同一个半天最顺路。'],
  ['food', '锦市场', '边走边尝试京都小吃，也可以找一家小店坐下来吃午餐。'],
  ['route', '哲学之道', '沿着运河散步，串起银阁寺和附近安静的街区。'],
  ['moment', '祇园傍晚散步', '留一点空白给灯笼亮起后的老街，不必把每一站都排满。'],
] as const;
const image = 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1400&q=85';

function makeItinerary(start: string, end: string): ItineraryDay[] {
  const outline = [
    ['抵达京都，慢慢进入状态', '入住后在附近散步，找一家顺眼的小店吃晚餐。', '祇园与鸭川边散步', '第一天留白，按抵达时间调整。'],
    ['鸟居与东山老街', '伏见稻荷大社，建议早点出发。', '清水寺、二年坂与三年坂', '穿舒适的鞋，东山坡道较多。'],
    ['京都的日常与风味', '锦市场边走边吃。', '新京极或河原町自由活动', '市场营业时间可能变化，出发前确认。'],
    ['沿着哲学之道慢行', '银阁寺与哲学之道散步。', '在附近咖啡馆休息，按体力加一站。', '春秋旺季预留更多交通时间。'],
    ['告别京都', '在住宿附近吃早餐、整理行李。', '按返程时间前往车站。', '如有更多天数，可考虑安排岚山或奈良一日游。'],
  ];
  return getDateRange(start, end).map((date, index) => {
    const [title, morning, afternoon, notes] = outline[Math.min(index, outline.length - 1)];
    return { date, title: index >= outline.length ? `自由探索 · 第 ${index + 1} 天` : title, morning: index >= outline.length ? '从收藏的地点中挑选今天最想去的一处。' : morning, afternoon: index >= outline.length ? '留出弹性时间，按天气和体力调整。' : afternoon, evening: '晚餐后自由散步，早点休息，为明天留些精力。', notes };
  });
}

function replyTo(message: string) {
  const text = message.toLowerCase();
  if (/海|自然|温泉|mountain|nature/.test(text)) return '喜欢自然的话，可以把节奏放慢：京都保留两三天，再加一天岚山竹林与渡月桥；如果有一周以上，也可以考虑箱根温泉。你可以继续告诉我预算或旅行天数，我会据此调整。';
  if (/吃|美食|料理|food|预算|便宜/.test(text)) return '那我会把锦市场、居酒屋和咖啡馆放进重点，同时每天安排一段自由探索时间。京都的餐厅选择很多，热门店建议提前确认是否需要预约。';
  if (/几天|天数|一周|周末|日期|date|day/.test(text)) return '这份示例先按 5 天安排。日期可以在生成后继续编辑；如果你告诉我确切出发日期和天数，我就能把每天的日期也排好。';
  return '收到，我会把这个偏好放进安排里。京都适合把相邻街区放在同一天，并给散步和用餐留出余地。你也可以告诉我旅行天数、预算，或更偏爱历史、美食还是自然。';
}

export default function AiPlanner() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState('');
  const [mood, setMood] = useState('文化与街巷');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const send = (text: string) => {
    const value = text.trim();
    if (!value) return;
    setMessages((items) => [...items, { role: 'user', text: value }, { role: 'assistant', text: replyTo(value) }]);
    setInput('');
  };
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => { event.preventDefault(); send(input); };
  const createPlan = async () => {
    setSaving(true); setError('');
    try {
      const params = new URLSearchParams({ name: 'Kyoto', count: '1', language: 'en', format: 'json', countryCode: 'JP' });
      const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`);
      if (!response.ok) throw new Error('Could not look up Kyoto');
      const result = await response.json() as { results?: { name: string; country: string; country_code: string; latitude: number; longitude: number }[] };
      const location = result.results?.[0];
      if (!location) throw new Error('Kyoto location was not found');
      const startDate = new Date(); startDate.setDate(startDate.getDate() + 30);
      const endDate = new Date(startDate); endDate.setDate(endDate.getDate() + 4);
      const iso = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      const start = iso(startDate); const end = iso(endDate);
      const inspirations: PlanInspiration[] = inspirationSeeds.map(([kind, locationName, reason]) => ({ id: createId(), kind, locationName, reason, imageUrl: '' }));
      const plan: TripPlan = { id: createId(), city: location.name, country: location.country, countryCode: location.country_code.toUpperCase(), lane: 0, start, end, image: 'photo-1493976040374-85c8e12f0c0e', alt: 'Kyoto at dusk', coordinates: { lat: location.latitude, lon: location.longitude }, coverImage: image, summary: `第一次探索日本，从京都的寺院、老街与日常风味开始。这是一份 ${mood} 主题的 5 天轻松行程，可以继续按你的节奏编辑。`, budget: null, tags: ['First Japan trip', mood, 'Slow travel'], inspirations, itinerary: makeItinerary(start, end), updatedAt: new Date().toISOString() };
      if (!writeTripPlans([plan, ...readTripPlans()])) {
        setError('无法保存：所有行程都必须有确认过的城市和地图坐标。');
        return;
      }
      navigate(`/trips/${plan.id}`);
    } catch {
      setError('暂时无法确认京都的地图坐标，请检查网络后重试。');
    } finally { setSaving(false); }
  };

  return <div className="ai-planner-page"><div className="ai-planner-shell">
    <Link className="trip-back" to="/trips"><MapPin /> 返回我的旅行</Link>
    <header className="ai-planner-heading"><span className="trip-eyebrow"><Sparkles /> YOUR TRAVEL COMPANION</span><h1>让下一段旅程，<em>从对话开始。</em></h1><p>说说你想去哪里、喜欢什么。一起找到灵感，再把喜欢的想法变成行程。</p></header>
    <div className="ai-workspace">
      <section className="ai-chat-panel" aria-label="旅行助手对话">
        <div className="ai-chat-top"><span className="ai-avatar"><Bot /></span><div><strong>Roamio 旅行助手</strong><small><i /> 灵感模式 · 日本</small></div><span className="ai-mode"><WandSparkles /> 灵感模式</span></div>
        <div className="ai-messages" aria-live="polite">{messages.map((message, index) => <div className={`ai-message ${message.role}`} key={`${index}-${message.text}`}>{message.role === 'assistant' && <span className="ai-message-avatar"><Sparkles /></span>}<p>{message.text}</p></div>)}<div className="ai-quick-prompts"><span>试着问我</span>{['第一次去日本，玩几天合适？', '我更喜欢美食和当地生活', '想安排自然风景和温泉'].map((prompt) => <button type="button" key={prompt} onClick={() => send(prompt)}>{prompt}</button>)}</div></div>
        <form className="ai-composer" onSubmit={handleSubmit}><input aria-label="发送消息给旅行助手" value={input} onChange={(event) => setInput(event.target.value)} placeholder="告诉我你喜欢什么，或继续调整计划…" /><button aria-label="发送" type="submit" disabled={!input.trim()}><ArrowUp /></button><small>灵感建议仅供参考，营业时间与预约信息请出发前确认。</small></form>
      </section>
      <aside className="ai-plan-panel"><div className="ai-plan-image" style={{ backgroundImage: `linear-gradient(0deg,#1c302bd9,transparent 76%),url("${image}")` }}><span><MapPin /> JAPAN · 5 DAYS</span><h2>京都，慢慢认识日本</h2></div><div className="ai-plan-content"><div className="ai-plan-intro"><span>为第一次到访准备</span><p>从千年寺院到巷口小店，走一条不赶路的京都路线。</p></div><div className="ai-mood-picker"><span>这次旅行更想要</span><div>{['文化与街巷', '美食与日常', '自然与慢游'].map((item) => <button type="button" className={mood === item ? 'selected' : ''} key={item} onClick={() => setMood(item)}>{mood === item && <Check />}{item}</button>)}</div></div><div className="ai-highlights"><span>行程灵感</span>{inspirationSeeds.slice(0, 4).map(([, name, reason], index) => <div key={name}><b>0{index + 1}</b><p><strong>{name}</strong><small>{reason}</small></p></div>)}</div>{error && <p className="ai-error" role="alert">{error}</p>}<button className="ai-create-button" type="button" onClick={createPlan} disabled={saving}>{saving ? '正在准备行程…' : <><Sparkles /> 按这个计划生成行程</>}</button><small className="ai-save-note">生成后可在「我的旅行」继续修改日期与细节。</small></div></aside>
    </div>
    <p className="ai-prototype-note">当前为旅行灵感原型；接入 AI 模型后，对话推荐可根据你的每条消息动态生成。</p>
  </div></div>;
}
