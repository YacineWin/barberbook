# Dokie.ai Presentation Prompt (Barber Booking App)

Create a clean, professional presentation for a PFA demo. Use a modern, minimal style with barber-themed accents (dark navy + warm gold). The presentation should be in French and ready for tomorrow.

## Project Summary
- App name: BarberBook (or FreshCut / TrimTime)
- Platform: Mobile app (Expo + Supabase)
- Roles: admin, barber, user
- Core flow: users browse barbers, book appointments, barbers accept/refuse, admin approves barbers

## Slide Structure (10-12 slides)

1. Title
   - Project name, subtitle: "Application mobile de reservation chez les barbiers"
   - Author name(s), date

2. Overview
   - Application mobile de reservation chez les barbiers
   - Roles: user, barber, admin
   - Parcours: browse -> book -> accept/refuse -> admin approval

3. Objectives
   - Simplify booking
   - Give barbers control of schedules
   - Admin validation for quality

4. Key Features (high level)
   - Auth (signup/login)
   - Browse barbers
   - Book appointment
   - Barber dashboard (accept/refuse)
   - Admin approval

5. User Stories (short)
   - "En tant qu'utilisateur, je veux reserver un rendez-vous afin d'obtenir une coupe."
   - "En tant que barbier, je veux gerer mes demandes afin d'organiser mon planning."
   - "En tant qu'admin, je veux valider les barbiers afin d'assurer la qualite."

6. Architecture / Tech Stack
   - Frontend: Expo React Native
   - Backend: Supabase (Auth + DB + RLS)
   - Roles + approval workflow

7. Database / Data Model (simple diagram)
   - profiles: role, barber_status
   - reservations: user_id, barber_id, start_time, status

8. Scrum / Organisation
   - Roles: Product Owner, Scrum Master, Developer (meme personne)
   - Sprints: Base, Barbers, Reservation, Advanced

9. Demo Flow
   - Sign up as barber -> pending
   - Admin approves
   - User books
   - Barber accepts/refuses

10. Results / Screenshots (placeholders)
   - Home list, booking, dashboard, admin approval

11. Conclusion + Future Work
   - Notifications
   - Payments
   - Maps / ratings

## Design Notes
- Use clear icons (calendar, user, scissors)
- Minimal text, bullet points
- Add 1 simple flow diagram (User -> Booking -> Barber -> Admin)
- Include 2-3 screenshots placeholders

## Tone
- Professional, concise, suitable for academic presentation
