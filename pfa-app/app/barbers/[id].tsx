import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';

type Barber = {
  id: string;
  display_name: string | null;
  location: string | null;
  price: number | null;
  rating: number | null;
};

export default function BarberDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const [barber, setBarber] = useState<Barber | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedHour, setSelectedHour] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const weekDays = useMemo(() => {
    const today = new Date();
    const start = new Date(today);
    const day = start.getDay();
    const diff = (day + 6) % 7;
    start.setDate(start.getDate() - diff);
    start.setHours(0, 0, 0, 0);

    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return date;
    });
  }, []);

  const hours = useMemo(() => Array.from({ length: 9 }, (_, index) => 9 + index), []);

  useEffect(() => {
    const loadBarber = async () => {
      if (!id) return;

      const { data, error: fetchError } = await supabase
        .from('profiles')
        .select('id, display_name, location, price, rating')
        .eq('id', id)
        .single();

      if (fetchError) {
        setError(fetchError.message);
        return;
      }

      setBarber(data);
    };

    setLoading(true);
    loadBarber().finally(() => setLoading(false));
  }, [id]);

  const bookNow = async () => {
    setError('');
    setSuccess('');

    if (!session?.user?.id) {
      setError('Please sign in first.');
      return;
    }

    if (!selectedDate || selectedHour === null) {
      setError('Select a day and hour.');
      return;
    }

    const startTime = new Date(selectedDate);
    startTime.setHours(selectedHour, 0, 0, 0);

    const { error: insertError } = await supabase.from('reservations').insert({
      user_id: session.user.id,
      barber_id: id,
      start_time: startTime.toISOString(),
    });

    if (insertError) {
      setError(insertError.message);
      return;
    }

    setSuccess('Reservation created.');
    setSelectedDate(null);
    setSelectedHour(null);
    router.push('/(tabs)/bookings');
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!barber) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>Barber not found.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{barber.display_name || 'Barber'}</Text>
      <Text style={styles.subTitle}>{barber.location || 'Location not set'}</Text>

      <View style={styles.infoRow}>
        <Text style={styles.infoLabel}>Price</Text>
        <Text style={styles.infoValue}>{barber.price ? `${barber.price} DT` : 'N/A'}</Text>
      </View>
      <View style={styles.infoRow}>
        <Text style={styles.infoLabel}>Rating</Text>
        <Text style={styles.infoValue}>{barber.rating ? barber.rating : 'New'}</Text>
      </View>

      <Text style={styles.section}>Pick a day (this week)</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dayRow}>
        {weekDays.map((date) => {
          const isSelected =
            selectedDate?.toDateString() === date.toDateString();
          const label = date.toLocaleDateString('en-US', { weekday: 'short' });
          const dayNum = date.getDate();
          return (
            <Pressable
              key={date.toISOString()}
              style={[styles.dayCard, isSelected && styles.dayCardActive]}
              onPress={() => setSelectedDate(date)}>
              <Text style={[styles.dayLabel, isSelected && styles.dayLabelActive]}>
                {label}
              </Text>
              <Text style={[styles.dayNumber, isSelected && styles.dayLabelActive]}>
                {dayNum}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Text style={styles.section}>Pick an hour</Text>
      <View style={styles.hourGrid}>
        {hours.map((hour) => {
          const isSelected = selectedHour === hour;
          return (
            <Pressable
              key={hour}
              style={[styles.hourCard, isSelected && styles.hourCardActive]}
              onPress={() => setSelectedHour(hour)}>
              <Text style={[styles.hourText, isSelected && styles.hourTextActive]}>
                {hour}:00
              </Text>
            </Pressable>
          );
        })}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {success ? <Text style={styles.notice}>{success}</Text> : null}

      <Pressable style={styles.button} onPress={bookNow}>
        <Text style={styles.buttonText}>Confirm booking</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 6,
  },
  subTitle: {
    color: '#666',
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  infoLabel: {
    color: '#666',
  },
  infoValue: {
    fontWeight: '600',
  },
  section: {
    marginTop: 20,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  dayRow: {
    flexGrow: 0,
  },
  dayCard: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginRight: 10,
    alignItems: 'center',
  },
  dayCardActive: {
    backgroundColor: '#111',
    borderColor: '#111',
  },
  dayLabel: {
    fontSize: 12,
    color: '#666',
  },
  dayNumber: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 4,
    color: '#111',
  },
  dayLabelActive: {
    color: '#fff',
  },
  hourGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  hourCard: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  hourCardActive: {
    backgroundColor: '#111',
    borderColor: '#111',
  },
  hourText: {
    color: '#111',
    fontWeight: '600',
  },
  hourTextActive: {
    color: '#fff',
  },
  button: {
    marginTop: 16,
    backgroundColor: '#111',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
  },
  error: {
    color: '#b00020',
    marginTop: 8,
  },
  notice: {
    color: '#0a6c2f',
    marginTop: 8,
  },
});
