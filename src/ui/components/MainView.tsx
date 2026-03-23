import React, { useState } from 'react';
import { StudentAgent } from '../../core/model/StudentAgent';
import { SAOMEdge } from '../../core/model/SAOMEngine';

interface MainViewProps {
  students: StudentAgent[];
  edges: SAOMEdge[];
  previewEdges?: SAOMEdge[]; // Used when action is hovered
  onSeatChange: (studentId: string, newX: number, newY: number) => void;
}

// Map logical IDs to x, y coordinates for demonstration
interface SeatPosition {
  x: number;
  y: number;
}

export const MainView: React.FC<MainViewProps> = ({ students, edges, previewEdges, onSeatChange }) => {
  const [positions, setPositions] = useState<Record<string, SeatPosition>>({});
  const [selectedStudent, setSelectedStudent] = useState<StudentAgent | null>(null);

  // Initialize generic grid positions if not set
  React.useEffect(() => {
    const defaultPos: Record<string, SeatPosition> = {};
    students.forEach((s, i) => {
      const col = i % 6;
      const row = Math.floor(i / 6);
      defaultPos[s.id] = { x: col * 120 + 60, y: row * 100 + 80 };
    });
    setPositions(defaultPos);
  }, [students]);

  const displayedEdges = previewEdges || edges;

  return (
    <div className="relative w-full h-[600px] bg-white rounded-lg shadow border border-gray-200 overflow-hidden group">
      <h3 className="absolute top-2 left-4 text-xs font-bold text-gray-500 z-10">教室マップ (Main View)</h3>
      
      {/* SVG Sociogram Layer */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
        {displayedEdges.map((edge, idx) => {
          const posA = positions[edge.from];
          const posB = positions[edge.to];
          if (!posA || !posB) return null;
          
          const isAffinity = edge.weight > 0;
          const isHostility = edge.weight < -0.2;
          
          if (!isAffinity && !isHostility) return null; // Ignore neutral edges for clarity

          // Hostility is red wavy line, Affinity is blue solid line
          return (
             <g key={idx} className={`transition-all duration-300 ${previewEdges ? 'opacity-70' : 'opacity-100'}`}>
                {isHostility ? (
                   // Red wavy line approximated via simple SVG dash/curve
                   <line 
                     x1={posA.x} y1={posA.y} x2={posB.x} y2={posB.y} 
                     stroke="red" strokeWidth={Math.abs(edge.weight) * 3} 
                     strokeDasharray="4 4" 
                     className="animate-pulse"
                   />
                ) : (
                   // Blue solid line
                   <line 
                     x1={posA.x} y1={posA.y} x2={posB.x} y2={posB.y} 
                     stroke="rgba(59, 130, 246, 0.6)" strokeWidth={edge.weight * 5} 
                   />
                )}
             </g>
          )
        })}
      </svg>

      {/* HTML Student Icons Layer (Draggable) */}
      {students.map(student => {
        const pos = positions[student.id];
        if (!pos) return null;

        return (
          <div 
            key={student.id}
            draggable
            onDragEnd={(e) => {
              // Very simplified drag and drop update
              const newX = e.clientX - e.currentTarget.parentElement!.getBoundingClientRect().left;
              const newY = e.clientY - e.currentTarget.parentElement!.getBoundingClientRect().top;
              setPositions(prev => ({ ...prev, [student.id]: { x: newX, y: newY } }));
              onSeatChange(student.id, newX, newY);
            }}
            onClick={() => setSelectedStudent(student)}
            className="absolute -translate-x-1/2 -translate-y-1/2 z-10 cursor-pointer flex flex-col items-center hover:scale-110 transition-transform"
            style={{ left: pos.x, top: pos.y }}
          >
            <div className={`w-10 h-10 rounded-full border-2 shadow-sm flex items-center justify-center font-bold text-sm
              ${student.l2.stress > 0.7 ? 'bg-red-100 border-red-500' : 
                student.l1.sesLevel < 0.3 ? 'bg-yellow-50 border-yellow-300' : 'bg-gray-100 border-gray-300'}`}
            >
              {student.name.slice(0,1)}
            </div>
            <span className="text-xs font-medium mt-1 bg-white/80 px-1 rounded">{student.name}</span>
            {student.l3_l4.engagement.cognitive < 0.3 && (
              <span className="absolute -top-2 -right-2 text-xs bg-blue-500 text-white rounded-full w-4 h-4 flex items-center justify-center">💤</span>
            )}
          </div>
        )
      })}

      {/* Pop-up Info Modal */}
      {selectedStudent && (
        <div className="absolute right-4 top-4 w-64 bg-white/95 backdrop-blur shadow-xl border border-gray-200 rounded-lg p-4 z-20">
          <div className="flex justify-between items-start mb-2">
            <h4 className="font-bold text-gray-800">{selectedStudent.name} ({selectedStudent.grade}年)</h4>
            <button onClick={() => setSelectedStudent(null)} className="text-gray-400 hover:text-red-500">×</button>
          </div>
          <div className="text-xs space-y-2 text-gray-600">
            <p><strong>自己効力感:</strong> {(selectedStudent.l2.selfEfficacy * 100).toFixed(0)}%</p>
            <p><strong>ストレス:</strong> {(selectedStudent.l2.stress * 100).toFixed(0)}%</p>
            <p><strong>レジリエンス:</strong> {(selectedStudent.l2.resilience * 100).toFixed(0)}%</p>
            <div className="w-full bg-gray-200 rounded-full h-1.5 mt-1">
              <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: `${selectedStudent.l2.selfEfficacy * 100}%` }}></div>
            </div>
            {student.l1.baseSleepDuration < 6 && <p className="text-red-500 font-semibold mt-1">⚠️ 睡眠不足リスク</p>}
          </div>
        </div>
      )}
    </div>
  );
};
