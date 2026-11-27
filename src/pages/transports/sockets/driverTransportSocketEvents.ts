export const driverTransportSocketEvents = {
  created: 'drivers:transport_created',
  accepted: 'drivers:transport_accepted',
  pickedUp: 'drivers:transport_picked_up',
  delivered: 'drivers:transport_delivered',
  cancelled: 'drivers:transport_cancelled',
  statusChanged: 'drivers:transport_status_changed',
} as const
