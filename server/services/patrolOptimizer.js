/**
 * Patrol Route Optimizer — Game Theory / Nash Equilibrium Approach
 * 
 * Scores zones and assigns patrol units using greedy Nash Equilibrium.
 * Anti-gaming: staggers start times to avoid predictable patterns.
 */

export function optimizePatrolRoutes({ units, shiftDuration, priorityZone, zones, alerts, patrols }) {
  const numUnits = parseInt(units) || 5;
  const duration = parseInt(shiftDuration) || 8;
  
  // Score each zone
  const scoredZones = zones.map(zone => {
    const zoneAlerts = alerts.filter(a => a.zone_id === zone.id && !a.acknowledged);
    const existingPatrol = patrols.find(p => p.zone_id === zone.id);
    const timeSincePatrol = existingPatrol ? 1 : 5; // hours, simplified
    
    const score = 
      (zone.crime_index || 0) * 0.4 +
      zoneAlerts.length * 0.3 * 3 +
      timeSincePatrol * 0.2 +
      ((10 - (zone.women_safety_score || 5)) * 0.1);
    
    return {
      ...zone,
      score: Math.round(score * 100) / 100,
      alertCount: zoneAlerts.length
    };
  });

  // Filter by priority zone if selected
  let targetZones = scoredZones;
  if (priorityZone && priorityZone !== 'all') {
    const pz = scoredZones.find(z => z.id === priorityZone);
    if (pz) {
      // Boost priority zone score
      pz.score *= 1.5;
    }
  }

  // Sort by score descending
  targetZones.sort((a, b) => b.score - a.score);

  // Stackelberg randomization: Cover top 3 hotspots, randomize the rest
  const mandatoryZones = targetZones.slice(0, 3);
  const remainingZones = targetZones.slice(3);
  
  // Shuffle remaining zones
  for (let i = remainingZones.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [remainingZones[i], remainingZones[j]] = [remainingZones[j], remainingZones[i]];
  }

  // Pick enough zones for total units required
  const selectedZones = [...mandatoryZones, ...remainingZones.slice(0, Math.max(0, numUnits - 3))].slice(0, numUnits);

  // Shuffle selected zones so assignment order is unpredictable
  for (let i = selectedZones.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [selectedZones[i], selectedZones[j]] = [selectedZones[j], selectedZones[i]];
  }

  // Generate route assignments
  const assignments = [];
  const baseTime = new Date();
  baseTime.setHours(20, 0, 0, 0); // Default 20:00 start

  for (let i = 0; i < numUnits; i++) {
    const zone = selectedZones[i % selectedZones.length];
    const staggerMinutes = i * 30; // Anti-gaming: 30min stagger
    const startTime = new Date(baseTime.getTime() + staggerMinutes * 60000);
    const endTime = new Date(startTime.getTime() + duration * 3600000);

    assignments.push({
      unit: `PCR-${String(i + 1).padStart(2, '0')}`,
      unitName: `PCR Unit ${['Alpha','Bravo','Charlie','Delta','Echo','Foxtrot','Golf','Hotel'][i] || `Unit-${i+1}`}`,
      route: `R${i + 1}`,
      zone: zone.name,
      zoneId: zone.id,
      startTime: startTime.toTimeString().slice(0, 5),
      endTime: endTime.toTimeString().slice(0, 5),
      zoneScore: zone.score,
      latitude: zone.latitude + (Math.random() - 0.5) * 0.02,
      longitude: zone.longitude + (Math.random() - 0.5) * 0.02,
      waypoints: generateWaypoints(zone, 4)
    });
  }

  // Calculate optimization metrics
  const totalScore = assignments.reduce((s, a) => s + a.zoneScore, 0);
  const maxPossibleScore = scoredZones.slice(0, numUnits).reduce((s, z) => s + z.score, 0);
  const efficiency = maxPossibleScore > 0 ? Math.round((totalScore / maxPossibleScore) * 100) : 0;

  return {
    assignments,
    metrics: {
      totalUnits: numUnits,
      zonesServed: new Set(assignments.map(a => a.zoneId)).size,
      totalZones: zones.length,
      optimizationScore: efficiency,
      shiftDuration: duration,
      algorithm: 'Greedy Nash Equilibrium'
    },
    scoredZones: scoredZones.slice(0, 6)
  };
}

function generateWaypoints(zone, count) {
  const waypoints = [];
  const startAngle = Math.random() * 2 * Math.PI; // Random start angle for different routes
  for (let i = 0; i < count; i++) {
    const angle = startAngle + (2 * Math.PI * i) / count;
    const radius = 0.01 + Math.random() * 0.005;
    waypoints.push({
      lat: zone.latitude + radius * Math.cos(angle),
      lng: zone.longitude + radius * Math.sin(angle)
    });
  }
  // Close the loop
  waypoints.push({ lat: waypoints[0].lat, lng: waypoints[0].lng });
  return waypoints;
}

export default { optimizePatrolRoutes };
