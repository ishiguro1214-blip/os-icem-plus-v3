import React from 'react';

export interface ActionOption {
  id: string;
  label: string;
  type: 'praise' | 'scold' | 'individual_scm' | 'brief_meeting';
  previewDelta: {
    vitality: number;
    security: number;
    discipline: number;
  };
}

interface ActionSuggestViewProps {
  suggestions: ActionOption[];
  onHoverAction: (actionId: string | null) => void;
  onExecuteAction: (actionId: string, actionText: string) => void;
  isTeacherBurnout: boolean;
}

export const ActionSuggestView: React.FC<ActionSuggestViewProps> = ({ 
  suggestions, 
  onHoverAction, 
  onExecuteAction, 
  isTeacherBurnout 
}) => {
  const [customInput, setCustomInput] = React.useState('');

  return (
    <div className="w-full bg-white rounded-lg shadow border border-gray-200 p-4 h-full flex flex-col">
      <h3 className="text-sm font-bold text-gray-800 border-b pb-2 mb-4">⚡ アクション＆サジェスト (Intervention)</h3>
      
      {isTeacherBurnout && (
        <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-3 mb-4 text-xs">
          <strong>⚠️ バーンアウト警告:</strong> 教師の疲労が蓄積しており、サジェストの質が低下（視野狭窄ペナルティ）しています。
        </div>
      )}

      <div className="flex-1 overflow-y-auto pr-2 space-y-3">
        {suggestions.map(action => (
          <button
            key={action.id}
            onMouseEnter={() => onHoverAction(action.id)}
            onMouseLeave={() => onHoverAction(null)}
            onClick={() => onExecuteAction(action.id, action.label)}
            className="w-full text-left p-3 rounded border border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all flex flex-col group"
          >
            <span className="font-medium text-sm text-gray-800 group-hover:text-blue-700">{action.label}</span>
            <span className="text-xs text-gray-500 mt-1 uppercase tracking-wide">
              {action.type === 'praise' ? '🟢 具体的・肯定的' : 
               action.type === 'brief_meeting' ? '🔵 未来志向面談' :
               action.type === 'individual_scm' ? '🟡 個別非対決的' : '🔴 非難的アプローチ'}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-4 pt-4 border-t">
         <label className="text-xs font-bold text-gray-600 mb-2 block">自由記述（非決定的な自然言語入力）</label>
         <textarea 
            className="w-full border rounded p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" 
            rows={3}
            placeholder="教師の言葉かけ（例：「〇〇できているね！素晴らしいよ」）"
            value={customInput}
            onChange={e => setCustomInput(e.target.value)}
          />
          <button 
             className="w-full mt-2 bg-slate-800 hover:bg-slate-900 text-white text-sm font-bold py-2 rounded transition-colors"
             onClick={() => onExecuteAction('custom', customInput)}
          >
            実行してLLMに推論させる
          </button>
      </div>
    </div>
  );
};
