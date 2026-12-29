import React, { useEffect, useMemo, useState } from 'react';
import { requestJson } from '../../global/api';

const formatDate = (value) => value
  ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
  : 'Not started';

const ResultsModule = ({ exams }) => {
  const completedExams = useMemo(() => exams.filter((exam) => exam.status === 'completed'), [exams]);
  const [examId, setExamId] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const selectedExamId = examId || String(completedExams[0]?.exam_id || '');

  useEffect(() => {
    if (!selectedExamId) {
      return;
    }

    let cancelled = false;
    const loadResults = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await requestJson(`/api/exams/${selectedExamId}/results`);
        if (!cancelled) setResult(data);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Unable to load results.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadResults();

    return () => { cancelled = true; };
  }, [selectedExamId]);

  const students = result?.students || [];
  const submitted = students.filter((student) => Number(student.is_submitted));
  const scores = submitted.map((student) => Number(student.total_score) || 0);
  const average = scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : 0;
  const totalMarks = Number(result?.exam?.total_marks) || 0;

  return (
    <section className="mt-7 rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-slate-900">Exam results</h2>
            <span className="rounded-full bg-cyan-50 px-2 py-0.5 text-xs font-semibold text-cyan-700">Evaluate</span>
          </div>
          <p className="mt-1 text-sm text-slate-500">Review student scores and submission details for a completed exam.</p>
        </div>
        <select value={selectedExamId} onChange={(event) => { setExamId(event.target.value); setResult(null); setError(''); }} disabled={!completedExams.length} className="min-w-56 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 disabled:bg-slate-50">
          <option value="">{completedExams.length ? 'Select a completed exam' : 'No completed exams'}</option>
          {completedExams.map((exam) => <option key={exam.exam_id} value={exam.exam_id}>{exam.title}</option>)}
        </select>
      </div>

      {error && <p className="px-6 py-5 text-sm text-red-600">{error}</p>}
      {loading && <p className="px-6 py-10 text-center text-sm text-slate-500">Evaluating results...</p>}
      {!loading && !error && result && (
        <>
          <div className="grid grid-cols-2 gap-3 px-5 py-5 sm:grid-cols-4 sm:px-6">
            <Summary label="Students" value={students.length} />
            <Summary label="Submitted" value={`${submitted.length}/${students.length}`} />
            <Summary label="Average score" value={`${average.toFixed(1)} / ${totalMarks}`} />
            <Summary label="Completion" value={students.length ? `${Math.round((submitted.length / students.length) * 100)}%` : '0%'} />
          </div>
          <div className="overflow-x-auto px-5 pb-5 sm:px-6">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <tr><th className="px-3 py-3">Student</th><th className="px-3 py-3">Attempt</th><th className="px-3 py-3">Score</th><th className="px-3 py-3">Result</th><th className="px-3 py-3">Status</th></tr>
              </thead>
              <tbody>{students.map((student) => {
                const score = Number(student.total_score) || 0;
                const marks = Number(student.total_marks) || totalMarks;
                const passed = marks > 0 && score >= marks * 0.4;
                return <tr key={student.user_id} className="border-b border-slate-100 last:border-0">
                  <td className="px-3 py-3"><p className="font-semibold text-slate-900">{student.full_name || 'Unnamed student'}</p><p className="text-xs text-slate-500">{student.email}</p></td>
                  <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-500"><p>Started: {formatDate(student.started_at)}</p><p>Ended: {formatDate(student.completed_at)}</p></td>
                  <td className="whitespace-nowrap px-3 py-3 font-semibold text-slate-800">{score} / {marks}</td>
                  <td className="px-3 py-3"><span className={`rounded-full px-2 py-1 text-xs font-semibold ${passed ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{passed ? 'Pass' : 'Needs review'}</span></td>
                  <td className="px-3 py-3 text-xs font-semibold text-slate-600">{Number(student.is_submitted) ? 'Submitted' : 'Not submitted'}</td>
                </tr>;
              })}</tbody>
            </table>
          </div>
        </>
      )}
      {!loading && !error && !result && <p className="px-6 py-10 text-center text-sm text-slate-500">Select a completed exam to view evaluated results.</p>}
    </section>
  );
};

const Summary = ({ label, value }) => <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-lg font-semibold text-slate-900">{value}</p></div>;

export default ResultsModule;