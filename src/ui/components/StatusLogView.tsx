import React, { useMemo } from 'react';
import { StudentAgent } from '../../core/model/StudentAgent';

interface StatusLogViewProps {
  students: StudentAgent[];
  previewClimate?: { vitality: number; security: number; discipline: number };
}

export const StatusLogView: React.FC<StatusLogViewProps> = ({ students, previewClimate }) => {
  // Aggregate classroom average engagement and climate
  const classStats = useMemo(() => {
    let behavioral = 0, emotional = 0, cognitive = 0, agentic = 0;
    
    students.forEach(s => {
      behavioral += s.l3_l4.engagement.behavioral;
      emotional += s.l3_l4.engagement.emotional;
      cognitive += s.l3_l4.engagement.cognitive;
      agentic += s.l3_l4.engagement.agentic;
    });

    const total = Math.max(1, students.length);
    return {
      engagement: {
        behavioral: (behavioral / total) * 100,
        emotional: (emotional / total) * 100,
        cognitive: (cognitive / total) * 100,
        agentic: (agentic / total) * 100,
      },
      // Rough approximation for CES factors based on engagement and average stress
      climate: {
        vitality: (agentic / total) * 100,
        security: Math.max(0, 100 - (students.reduce((acc, s) => acc + s.l2.stress, 0) / total) * 100),
        discipline: (behavioral / total) * 100,
      }
    };
  }, [students]);

  const displayClimate = previewClimate || classStats.climate;

  const renderMeter = (label: string, value: number, color: string) => (
    <div className="mb-3">
      <div className="flex justify-between text-xs mb-1 font-medium text-gray-700">
        <span>{label}</span>
        <span>{value.toFixed(1)}%</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
        <div 
          className={`h-2.5 rounded-full transition-all duration-700 ease-in-out ${color} ${previewClimate ? 'animate-pulse' : ''}`} 
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );

  return (
    <div className="w-full bg-white rounded-lg shadow border border-gray-200 p-4">
      <h3 className="text-sm font-bold text-gray-800 border-b pb-2 mb-4">📊 クラス状態分析 (Status & Logs)</h3>
      
      <div className="grid grid-cols-2 gap-6">
        {/* Class Climate Meters */}
        <div>
          <h4 className="text-xs font-semibold text-gray-500 mb-3 uppercase tracking-wider">CES 学級風土メーター</h4>
          {renderMeter("活気 (Vitality)", displayClimate.vitality, "bg-orange-500")}
          {renderMeter("安心感 (Security)", displayClimate.security, "bg-green-500")}
          {renderMeter("規律 (Discipline)", displayClimate.discipline, "bg-blue-600")}
        </div>

        {/* 4 Engagements Summary (Radar approximation via bars for simplicity here, conceptually a radar chart) */}
        <div>
          <h4 className="text-xs font-semibold text-gray-500 mb-3 uppercase tracking-wider">エンゲージメント (櫻井モデル)</h4>
          <div className="grid grid-cols-2 gap-2 text-center text-xs">
            <div className="bg-red-50 p-2 rounded">
              <div className="font-bold text-red-600 text-lg">{classStats.engagement.emotional.toFixed(0)}%</div>
              <div className="text-gray-600">情緒的</div>
            </div>
            <div className="bg-blue-50 p-2 rounded">
              <div className="font-bold text-blue-600 text-lg">{classStats.engagement.cognitive.toFixed(0)}%</div>
              <div className="text-gray-600">認知的</div>
            </div>
            <div className="bg-green-50 p-2 rounded">
              <div className="font-bold text-green-600 text-lg">{classStats.engagement.behavioral.toFixed(0)}%</div>
              <div className="text-gray-600">行動的</div>
            </div>
            <div className="bg-purple-50 p-2 rounded">
              <div className="font-bold text-purple-600 text-lg">{classStats.engagement.agentic.toFixed(0)}%</div>
              <div className="text-gray-600">主体的</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
