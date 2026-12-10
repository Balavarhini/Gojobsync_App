import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { api, Message } from './api';
import { useAuth } from './auth';

export type AppNotification = {
  id: string;
  title: string;
  message: string;
  sentAt: string;
  isRead: boolean;
  icon: 'briefcase-outline' | 'document-text-outline' | 'videocam-outline' | 'chatbubble-outline';
};

function toNotification(message: Message, locallyRead: Set<string>): AppNotification {
  const content = message.message.trim();
  const normalized = content.toLowerCase();
  const isJob = /\/careers\/jobs\/[A-Za-z0-9_-]+/.test(content) || normalized.includes('new job alert');
  const isInterview = normalized.includes('interview');
  const isApplication = /application|shortlisted|shortlist|offer/.test(normalized);

  return {
    id: message.id,
    title: isJob
      ? 'New job notification'
      : isInterview
        ? 'Interview update'
        : isApplication
          ? 'Application update'
          : message.sender === 'hr'
            ? 'Message from HR'
            : 'GoJobSync update',
    message: content,
    sentAt: message.sentAt,
    isRead: message.isRead || locallyRead.has(message.id),
    icon: isJob
      ? 'briefcase-outline'
      : isInterview
        ? 'videocam-outline'
        : isApplication
          ? 'document-text-outline'
          : 'chatbubble-outline',
  };
}

export function useNotifications() {
  const { candidate, readMessageIds, refreshUnreadMessages, markMessageRead, markAllMessagesRead } = useAuth();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    if (candidate?.emailVerified === false) {
      setItems([]);
      setLoading(false);
      setError('Verify your email to view account messages.');
      return;
    }
    try {
      await refreshUnreadMessages();
      const messages = await api<Message[]>('/api/mobile/messages');
      setItems(
        messages
          .map((message) => toNotification(message, readMessageIds))
          .sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime())
      );
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Could not load notifications.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [candidate?.emailVerified, readMessageIds, refreshUnreadMessages]);

  useFocusEffect(useCallback(() => {
    load();
  }, [load]));

  const markRead = useCallback(async (id: string) => {
    await markMessageRead(id);
    setItems((current) => current.map((item) => item.id === id ? { ...item, isRead: true } : item));
  }, [markMessageRead]);

  const markAllRead = useCallback(async () => {
    await markAllMessagesRead();
    setItems((current) => current.map((item) => ({ ...item, isRead: true })));
  }, [markAllMessagesRead]);

  return { items, loading, error, load, markRead, markAllRead };
}
