import { CheckCircle, Loader2, AlertCircle, ChevronDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import type { AgentStep } from '../../types';

interface AgentReasoningDisplayProps {
  steps: AgentStep[];
}

export function AgentReasoningDisplay({ steps }: AgentReasoningDisplayProps) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
        Agent Reasoning
      </h3>
      <div className="space-y-1">
        {steps.map((step) => (
          <StepRow key={step.id} step={step} />
        ))}
      </div>
    </div>
  );
}

function StepRow({ step }: { step: AgentStep }) {
  const [expanded, setExpanded] = useState(false);

  const statusIcon = {
    pending: <div className="w-4 h-4 rounded-full border-2 border-gray-300" />,
    running: <Loader2 size={16} className="text-primary-500 animate-spin" />,
    complete: <CheckCircle size={16} className="text-green-500" />,
    error: <AlertCircle size={16} className="text-red-500" />,
  }[step.status];

  const borderColor = {
    pending: 'border-gray-200',
    running: 'border-primary-300 bg-primary-50/50',
    complete: 'border-green-200',
    error: 'border-red-200 bg-red-50/50',
  }[step.status];

  return (
    <div className={`border rounded-lg ${borderColor} transition-all`}>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 px-3 py-2.5 text-left"
      >
        {statusIcon}
        <div className="flex-1 min-w-0">
          <span className="text-xs font-mono text-gray-400 mr-2">
            {step.phase}
          </span>
          <span className="text-sm font-medium text-gray-900">
            {step.description}
          </span>
        </div>
        {step.duration_ms != null && (
          <span className="text-xs text-gray-400">
            {(step.duration_ms / 1000).toFixed(1)}s
          </span>
        )}
        {step.result || step.reasoning ? (
          expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />
        ) : null}
      </button>

      {expanded && (step.reasoning || step.result) && (
        <div className="px-3 pb-3 pt-0 border-t border-gray-100">
          {step.reasoning && (
            <p className="text-sm text-gray-600 mt-2">{step.reasoning}</p>
          )}
          {step.result && (
            <pre className="mt-2 text-xs bg-white/80 p-2 rounded border border-gray-100 overflow-auto max-h-48">
              {JSON.stringify(step.result, null, 2)}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
