/* Firebase + EmailJS setup for the De Run Year End Function booking form.
   Same Firebase project and EmailJS service/template as the De Run Launch site.
   Needs these scripts loaded before it (see index.html):
   firebase-app-compat, firebase-firestore-compat, @emailjs/browser */
(function () {
  const firebaseConfig = {
    apiKey: "AIzaSyDloikLXiO9e41l94j31YeOkmWyjCmh86A",
    authDomain: "derun-f2665.firebaseapp.com",
    projectId: "derun-f2665",
    storageBucket: "derun-f2665.firebasestorage.app",
    messagingSenderId: "797689033847",
    appId: "1:797689033847:web:47e478df891450bedc0272"
  };
  const EMAILJS = { service: 'service_qovph9i', template: 'template_1gwktxy', publicKey: 'wuXZsGHjcpgvlQqE0' };

  firebase.initializeApp(firebaseConfig);
  const db = firebase.firestore();
  emailjs.init({ publicKey: EMAILJS.publicKey });

  const makeCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = new Uint8Array(6);
    crypto.getRandomValues(b);
    return 'DERUN-' + new Date().getFullYear() + '-' + Array.from(b, x => chars[x % chars.length]).join('');
  };
  const qrUrl = code => 'https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=8&data=' + encodeURIComponent(code);

  // Saves an athlete sign-up to Firestore (collection: athletes).
  window.joinAsAthlete = async function (d) {
    const record = {
      fullName: String(d.name || '').trim(), phone: String(d.phone || '').trim(), email: String(d.email || '').trim(),
      gender: d.gender || 'Not specified', city: String(d.city || '').trim(), level: d.level || 'beginner',
      club: String(d.club || '').trim(), message: String(d.message || '').trim(),
      contactConsent: !!d.consent, event: 'year-end-function',
      status: 'new', submittedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    try {
      await db.collection('athletes').add(record);
    } catch (err) {
      console.error(err);
      throw new Error('Sorry, we could not save your details. Check your connection and try again.');
    }
  };

  // Saves the booking to Firestore (doc id = ticket code), then emails the ticket.
  window.sendBookingEmail = async function (booking) {
    const code = makeCode();
    const name = String(booking.name || '').trim(), phone = String(booking.phone || '').trim(), email = String(booking.email || '').trim();
    const spots = parseInt(booking.spots, 10) || 1, note = String(booking.note || '').trim();

    const record = {
      fullName: name, phone: phone, email: email, ticketCode: code,
      event: 'year-end-function', spots: spots,
      submittedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    if (note) record.note = note;
    try {
      await db.collection('yearEndBookings').doc(code).set(record);
    } catch (err) {
      console.error(err);
      throw new Error('Sorry, we could not save your booking. Check your connection and try again.');
    }

    try {
      await emailjs.send(EMAILJS.service, EMAILJS.template, {
        to_name: name, to_email: email, phone: phone, spots: spots, note: note,
        ticket_code: code, qr_url: qrUrl(code)
      });
    } catch (err) {
      console.error(err);
      throw new Error('Your spot is booked (ticket ' + code + '), but we could not email your ticket. Please screenshot this message and keep it.');
    }
    return { ticketCode: code };
  };
})();
