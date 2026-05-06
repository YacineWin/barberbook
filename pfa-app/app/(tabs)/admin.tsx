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

type BarberRow = {
  id: string;
  display_name: string | null;
  location: string | null;
  price: number | null;
};

export default function AdminScreen() {
  const { profile } = useAuth();
  const [rows, setRows] = useState<BarberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPendingBarbers = async () => {
    const { data, error: fetchError } = await supabase
      .from('profiles')
      .select('id, display_name, location, price')
      .eq('role', 'barber')
      .eq('barber_status', 'pending')
      .order('created_at', { ascending: true });

    if (fetchError) {
      setError(fetchError.message);
      return;
    }

    setRows(data ?? []);
  };

  useEffect(() => {
    setLoading(true);
    setError('');
    loadPendingBarbers().finally(() => setLoading(false));
  }, []);

  const updateStatus = async (id: string, status: 'approved' | 'rejected') => {
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ barber_status: status })
      .eq('id', id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    loadPendingBarbers();
  };

  if (profile?.role !== 'admin') {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>Access restricted to admins.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Pending barbers</Text>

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
          ListEmptyComponent={<Text style={styles.empty}>No pending barbers.</Text>}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View>
                <Text style={styles.cardTitle}>{item.display_name || 'Barber'}</Text>
                <Text style={styles.cardSub}>{item.location || 'Location not set'}</Text>
                <Text style={styles.cardSub}>{item.price ? `${item.price} DT` : 'Price N/A'}</Text>
              </View>
              <View style={styles.cardRight}>
                <Pressable onPress={() => updateStatus(item.id, 'approved')}>
                  <Text style={styles.accept}>Approve</Text>
                </Pressable>
                <Pressable onPress={() => updateStatus(item.id, 'rejected')}>
                  <Text style={styles.refuse}>Reject</Text>
                </Pressable>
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
    gap: 8,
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
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
});
