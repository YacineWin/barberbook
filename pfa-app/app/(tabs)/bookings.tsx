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
  barber: {
    display_name: string | null;
    location: string | null;
  } | null;
};

export default function BookingsScreen() {
  const { session } = useAuth();
  const [rows, setRows] = useState<ReservationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReservations = async () => {
    if (!session?.user?.id) return;

    const { data, error: fetchError } = await supabase
      .from('reservations')
      .select(
        'id, start_time, status, barber:profiles!reservations_barber_id_fkey(display_name, location)'
      )
      .eq('user_id', session.user.id)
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

  const cancelReservation = async (id: string) => {
    const { error: updateError } = await supabase
      .from('reservations')
      .update({ status: 'canceled' })
      .eq('id', id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    loadReservations();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Your bookings</Text>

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
          ListEmptyComponent={<Text style={styles.empty}>No bookings yet.</Text>}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View>
                <Text style={styles.cardTitle}>{item.barber?.display_name || 'Barber'}</Text>
                <Text style={styles.cardSub}>{item.barber?.location || 'Location not set'}</Text>
                <Text style={styles.cardSub}>{new Date(item.start_time).toLocaleString()}</Text>
              </View>
              <View style={styles.cardRight}>
                <Text style={styles.status}>{item.status}</Text>
                {item.status === 'pending' ? (
                  <Pressable onPress={() => cancelReservation(item.id)}>
                    <Text style={styles.link}>Cancel</Text>
                  </Pressable>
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
  link: {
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
  center: {
    flex: 1,
    justifyContent: 'center',
  },
});
