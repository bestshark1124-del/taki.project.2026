import React, { useState, useEffect, useRef } from 'react';
import {
  AlertTriangle,
  MapPin,
  X,
  HelpCircle,
  CheckCircle,
  Search,
  ZoomIn,
  ZoomOut,
  Map as MapIcon
} from 'lucide-react';
import 'leaflet/dist/leaflet.css';

declare global {
  interface Window {
    L?: any;
  }
}

type TimelineNode = {
  id: string;
  country: string;
  title: string;
  period: string;
  x: number;
  y: number;
  w?: number;
  summary: string;
  keywords: string[];
  trap: {
    question: string;
    answer: string;
    explanation: string;
  };
};

const initialNodes: TimelineNode[] = [
  { id: 'jp-jomon', country: 'japan', title: '조몬 문화', period: '기원전 1만년경~', x: 100, y: 1360, summary: '• 일본 열도의 대표적 신석기 문화\n• 농경보다는 수렵, 어로, 채집이 중심\n• 표면에 새끼줄을 굴려 무늬를 낸 두꺼운 조몬 토기 사용\n• 주술적 의미를 담은 토우(여성상) 제작', keywords: ['수렵·채집', '조몬 토기(새끼줄)', '토우'], trap: { question: '조몬 시대에는 벼농사가 본격적으로 시작되어 금속기를 함께 사용하였다.', answer: 'X', explanation: '벼농사와 금속기가 수용된 것은 한반도 도래인이 넘어온 야요이 시대부터입니다.' } },
  { id: 'jp-yayoi', country: 'japan', title: '야요이 문화', period: '기원전 3세기경~', x: 4400, y: 1360, summary: '• 한반도에서 건너온 도래인에 의해 벼농사, 청동기, 철기가 동시에 수용됨\n• 금속기(동탁 등)를 주로 제사용 도구로 사용\n• 빈부 격차와 계급이 발생하며 100여 개의 소국(작은 나라) 형성', keywords: ['벼농사', '청동기·철기 동시 수용', '동탁(제사용)'], trap: { question: '야요이 시대에는 수렵과 채집을 중심으로 새끼줄 무늬가 있는 토기를 만들었다.', answer: 'X', explanation: '수렵·채집과 조몬 토기는 이전 시대인 신석기 시대의 조몬 문화입니다.' } },
  { id: 'kr-jeulmun', country: 'korea', title: '한반도 신석기', period: '기원전 8000년경~', x: 400, y: 720, summary: '• 강가나 바닷가에 막집이나 움집을 짓고 거주\n• 빗살무늬 토기를 사용하여 식량을 저장하고 조리함\n• 가락바퀴, 뼈바늘을 이용한 원시적 수공업\n• 애니미즘, 샤머니즘 등의 원시 신앙 발생', keywords: ['빗살무늬 토기', '움집', '가락바퀴'], trap: { question: '한반도 신석기 시대에는 비파형 동검을 사용하여 주변 부족을 정복하였다.', answer: 'X', explanation: '비파형 동검은 청동기 시대의 대표 유물입니다. 신석기 시대는 간석기를 사용했습니다.' } },
  { id: 'kr-bronze', country: 'korea', title: '만주·한반도 청동기', period: '기원전 1500년경~', x: 3200, y: 720, summary: '• 만주와 한반도 지역에 청동기 문화 보급\n• 대표 유물: 비파형 동검, 거친무늬 거울, 미송리식 토기\n• 농업 생산력 증가로 빈부 격차와 계급 발생\n• 고인돌, 돌널무덤 등 지배자의 무덤 축조 (이후 고조선 건국으로 이어짐)', keywords: ['비파형 동검', '미송리식 토기', '고인돌'], trap: { question: '이 시기 만주와 한반도에서는 세형 동검을 독자적으로 제작하였다.', answer: 'X', explanation: '세형 동검은 청동기 후반~철기 시대에 등장하는 유물입니다. 초기 청동기의 대표 유물은 비파형 동검입니다.' } }
];

const epochs = [
  { label: '기원전 1만년 전~', x: 100 },
  { label: '기원전 8000년경', x: 400 },
  { label: '기원전 5000년경', x: 800 }
];

const initialLinks = [
  { source: 'kr-jeulmun', target: 'kr-bronze', color: '#3b82f6' }
];

type Region = {
  lat: number;
  lng: number;
  radius: number;
  label: string;
};

const regionMap: Record<string, Region> = {
  'kr-jeulmun': { lat: 37.5, lng: 127.0, radius: 180000, label: '한반도 중부' },
  'jp-jomon': { lat: 36.0, lng: 138.0, radius: 350000, label: '일본 열도' },
  'jp-yayoi': { lat: 33.5, lng: 130.4, radius: 200000, label: '일본 규슈' },
  'kr-bronze': { lat: 41.0, lng: 125.0, radius: 280000, label: '만주·한반도 북부' }
};

const getNodePort = (id: string, port: string) => {
  const node = initialNodes.find((n) => n.id === id);
  if (!node) return { x: 0, y: 0 };
  const w = node.w || 224;
  const h = 160;

  switch (port) {
    case 'top':
      return { x: node.x + 112, y: node.y };
    case 'bottom':
      return { x: node.x + 112, y: node.y + h };
    case 'left':
      return { x: node.x, y: node.y + 80 };
    default:
      return { x: node.x + w, y: node.y + 80 };
  }
};

const EastAsiaMap = ({ activeId }: { activeId: string }) => {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const mapInstanceRef = useRef<any>(null);

  useEffect(() => {
    if (window.L) {
      setLeafletLoaded(true);
      return;
    }

    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(link);

    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.async = true;
    script.onload = () => setLeafletLoaded(true);
    document.head.appendChild(script);
  }, []);

  useEffect(() => {
    if (!leafletLoaded || !mapRef.current) return;

    const region = regionMap[activeId];
    if (!region) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const map = window.L.map(mapRef.current, {
      zoomControl: true,
      attributionControl: false
    }).setView([region.lat, region.lng], 4);

    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 10
    }).addTo(map);

    window.L.circle([region.lat, region.lng], {
      color: '#dc2626',
      fillColor: '#ef4444',
      fillOpacity: 0.35,
      radius: region.radius,
      weight: 3,
      dashArray: '6, 6'
    })
      .addTo(map)
      .bindTooltip(region.label, {
        permanent: true,
        direction: 'top',
        offset: [0, -20],
        className: 'leaflet-tooltip-custom'
      })
      .openTooltip();

    mapInstanceRef.current = map;

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [leafletLoaded, activeId]);

  return (
    <div className="map-shell">
      {!leafletLoaded && <div className="loading-text">실제 위성/지형 지도 불러오는 중...</div>}
      <div ref={mapRef} className="map-container" />
      <div className="map-label">
        <MapIcon size={16} className="map-icon" />
        동아시아 문화권 실제 인터랙티브 지도
      </div>
    </div>
  );
};

export default function App() {
  const [selectedNode, setSelectedNode] = useState<typeof initialNodes[number] | null>(null);
  const [zoom, setZoom] = useState(0.8);
  const [showQuizAnswer, setShowQuizAnswer] = useState(false);

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 0.1, 1.6));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 0.1, 0.5));

  const openModal = (node: typeof initialNodes[number]) => {
    setSelectedNode(node);
    setShowQuizAnswer(false);
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="title-group">
          <MapPin className="title-icon" size={24} />
          <h1>Taki. Project 2026</h1>
        </div>
        <div className="zoom-controls">
          <button onClick={handleZoomOut} className="zoom-btn"><ZoomOut size={20} /></button>
          <span>{Math.round(zoom * 100)}%</span>
          <button onClick={handleZoomIn} className="zoom-btn"><ZoomIn size={20} /></button>
        </div>
      </header>

      <main className="app-main">
        <div className="timeline-shell" style={{ transform: `scale(${zoom})` }}>
          <div className="timeline-grid">
            {epochs.map((ep) => (
              <div key={ep.x} className="timeline-marker" style={{ left: ep.x }}>
                {ep.label}
              </div>
            ))}
          </div>

          <div className="timeline-content">
            {initialNodes.map((node) => (
              <button
                key={node.id}
                className="timeline-node"
                style={{ left: node.x, top: node.y, width: node.w || 224 }}
                onClick={() => openModal(node)}
              >
                <div className="node-period">{node.period}</div>
                <div className="node-title">{node.title}</div>
                <div className="node-tags">
                  {node.keywords.map((kw) => (
                    <span key={kw} className="node-tag">#{kw}</span>
                  ))}
                </div>
              </button>
            ))}
          </div>
        </div>
      </main>

      {selectedNode && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header">
              <div>
                <div className="modal-period">{selectedNode.period}</div>
                <h2>{selectedNode.title}</h2>
              </div>
              <button className="modal-close" onClick={() => setSelectedNode(null)}>
                <X size={24} />
              </button>
            </div>

            <EastAsiaMap activeId={selectedNode.id} />

            <section className="modal-section">
              <h3><Search size={18} /> 단권화 핵심 요약</h3>
              <p>{selectedNode.summary}</p>
            </section>

            <section className="modal-section quiz-section">
              <div className="quiz-header">
                <AlertTriangle size={20} /> 내신 킬러 함정 주의!
              </div>
              <p className="quiz-question">Q. {selectedNode.trap.question}</p>

              {!showQuizAnswer ? (
                <button className="quiz-button" onClick={() => setShowQuizAnswer(true)}>
                  <HelpCircle size={20} /> 정답 및 해설 확인하기
                </button>
              ) : (
                <div className="quiz-answer-box">
                  <div className="quiz-answer-title">
                    <CheckCircle size={28} /> 정답: {selectedNode.trap.answer}
                  </div>
                  <p>{selectedNode.trap.explanation}</p>
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
