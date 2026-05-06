import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';

type ReservationRow = {
  id: string;
  start_time: string;
  status: string;
  user: {
    display_name: string | null;
  } | null;
};

export default function DashboardScreen() {
  const { session, profile } = useAuth();
  const [rows, setRows] = useState<ReservationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReservations = async () => {
    if (!session?.user?.id) return;

    const { data, error: fetchError } = await supabase
      .from('reservations')
      .select('id, start_time, status, user:profiles!reservations_user_id_fkey(display_name)')
      .eq('barber_id', session.user.id)
      .order('start_time', { ascending: true });

    if (fetchError) {
      setError(fetchError.message);
      return;
    }

    setRows((data ?? []) as ReservationRow[]);
  };

  useEffect(() => {
    setLoading(true);
    setError('');
    loadReservations().finally(() => setLoading(false));
  }, [session?.user?.id]);

  const updateStatus = async (id: string, status: 'accepted' | 'refused') => {
    const { error: updateError } = await supabase
      .from('reservations')
      .update({ status })
      .eq('id', id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    loadReservations();
  };

  if (profile?.role !== 'barber') {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>Access restricted to barbers.</Text>
      </View>
    );
  }

  if (profile.barber_status !== 'approved') {
    return (
      <View style={styles.center}>
        <Text style={styles.notice}>Your barber account is pending approval.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Your reservations</Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.empty}>No reservations yet.</Text>}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View>
                <Text style={styles.cardTitle}>{item.user?.display_name || 'Client'}</Text>
                <Text style={styles.cardSub}>{new Date(item.start_time).toLocaleString()}</Text>
              </View>
              <View style={styles.cardRight}>
                <Text style={styles.status}>{item.status}</Text>
                {item.status === 'pending' ? (
                  <View style={styles.actionRow}>
                    <Pressable onPress={() => updateStatus(item.id, 'accepted')}>
                      <Text style={styles.accept}>Accept</Text>
                    </Pressable>
                    <Pressable onPress={() => updateStatus(item.id, 'refused')}>
                      <Text style={styles.refuse}>Refuse</Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f7f7f7',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 12,
  },
  list: {
    paddingBottom: 20,
  },
  card: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 14,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  cardSub: {
    color: '#666',
    marginTop: 4,
  },
  cardRight: {
    alignItems: 'flex-end',
  },
  status: {
    textTransform: 'capitalize',
    fontWeight: '600',
    marginBottom: 6,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  accept: {
    color: '#0a6c2f',
    fontWeight: '600',
  },
  refuse: {
    color: '#b00020',
    fontWeight: '600',
  },
  empty: {
    textAlign: 'center',
    marginTop: 30,
    color: '#666',
  },
  error: {
    color: '#b00020',
    marginBottom: 8,
  },
  notice: {
    color: '#7a5c00',
    backgroundColor: '#fff8e1',
    padding: 12,
    borderRadius: 10,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
});
