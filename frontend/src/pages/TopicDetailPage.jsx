import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import TopicChecklistContent from '../components/TopicChecklistContent';

export default function TopicDetailPage() {
  const { id } = useParams();

  return (
    <div className="space-y-5">
      <Link
        to="/topics"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary hover:text-text-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to All Topics
      </Link>
      <TopicChecklistContent topicId={id} />
    </div>
  );
}
