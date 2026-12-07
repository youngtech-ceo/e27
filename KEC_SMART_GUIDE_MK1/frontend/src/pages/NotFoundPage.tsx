import React from 'react';
import { Link } from 'react-router-dom';

export const NotFoundPage: React.FC = () => (
  <div className="flex min-h-screen flex-col items-center justify-center bg-navy-950 bg-rd-grid px-4 text-center text-white">
    <h1 className="font-mono text-4xl font-bold text-electric-400">404</h1>
    <p className="mt-2 text-sm text-slate-300">Route not found in KEC Smart Guide MK1.</p>
    <div className="mt-5 flex gap-3">
      <Link to="/" className="rd-btn-primary">
        Robot Visitor UI
      </Link>
      <Link to="/admin" className="rd-btn-secondary">
        Admin Console
      </Link>
    </div>
  </div>
);
