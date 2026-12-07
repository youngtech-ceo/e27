import React, { useState } from 'react';
import { AdminSectionId, KnowledgeItem } from '../utils/types';
import { AdminLayout } from './AdminLayout';
import {
  DatabaseManagerView,
  PendingApprovalsView,
  QuickAddInfoView,
} from './KnowledgeSection';
import {
  AiGoogleTesterView,
  FirebaseSettingsView,
  OverviewView,
} from './OperationsSection';

export const AdminDashboardPage: React.FC = () => {
  const [activeSection, setActiveSection] = useState<AdminSectionId>('overview');
  const [editingItem, setEditingItem] = useState<KnowledgeItem | null>(null);

  const handleEditKnowledge = (item: KnowledgeItem) => {
    setEditingItem(item);
    setActiveSection('quick-add');
  };

  const renderSection = () => {
    switch (activeSection) {
      case 'overview':
        return <OverviewView onNavigate={setActiveSection} />;
      case 'quick-add':
        return (
          <QuickAddInfoView
            key={editingItem?.id ?? 'new'}
            editingItem={editingItem}
            onClearEditing={() => setEditingItem(null)}
          />
        );
      case 'database':
        return <DatabaseManagerView onEditItem={handleEditKnowledge} />;
      case 'approvals':
        return <PendingApprovalsView />;
      case 'ai-tester':
        return <AiGoogleTesterView />;
      case 'settings':
        return <FirebaseSettingsView />;
    }
  };

  return (
    <AdminLayout
      activeSection={activeSection}
      onSelectSection={(sec) => {
        if (sec !== 'quick-add') setEditingItem(null);
        setActiveSection(sec);
      }}
    >
      {renderSection()}
    </AdminLayout>
  );
};
