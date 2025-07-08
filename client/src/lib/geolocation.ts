// Haversine formula to calculate distance between two coordinates
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 3959; // Earth's radius in miles
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return Math.round(distance * 10) / 10; // Round to 1 decimal place
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

// Get user's current location
export function getCurrentLocation(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by this browser'));
      return;
    }

    // First try with high accuracy
    navigator.geolocation.getCurrentPosition(
      resolve,
      (error) => {
        console.log('High accuracy failed, trying with lower accuracy:', error);
        // If high accuracy fails, try with lower accuracy settings
        navigator.geolocation.getCurrentPosition(
          resolve,
          (secondError) => {
            console.error('Both location attempts failed:', secondError);
            reject(secondError);
          },
          {
            enableHighAccuracy: false,
            timeout: 15000,
            maximumAge: 600000 // 10 minutes
          }
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 300000 // 5 minutes
      }
    );
  });
}

// Get a short location name for header display
export async function getShortLocationName(lat: number, lon: number): Promise<string> {
  try {
    // Use higher zoom level for more detailed community information
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=16&addressdetails=1`
    );
    
    if (!response.ok) {
      throw new Error('Failed to fetch address');
    }
    
    const data = await response.json();

    
    if (data.address) {
      // Try to find the best community identifier
      const community = data.address.neighbourhood || 
                       data.address.suburb || 
                       data.address.hamlet || 
                       data.address.quarter || 
                       data.address.residential ||
                       data.address.village;
                       
      const city = data.address.city || 
                  data.address.town || 
                  data.address.municipality ||
                  data.address.county;



      // Display community and city if both are available
      if (community && city && community !== city) {
        return `${community}, ${city}`;
      }
      
      // Special handling for towns/cities with counties (like Texas locations)
      if (data.address.town && data.address.county) {
        return `${data.address.town}, ${data.address.county}`;
      }
      
      // Handle city with county
      if (data.address.city && data.address.county && data.address.city !== data.address.county) {
        return `${data.address.city}, ${data.address.county}`;
      }
      
      // Special case: if we have a county and it's different from the city
      if (data.address.county && city && data.address.county !== city) {
        return city ? `${city}, ${data.address.county}` : data.address.county;
      }
      
      // If only city is available, use it
      if (city) {
        return city;
      }
      
      // If only community is available, use it
      if (community) {
        return community;
      }
      
      // Try state/province as fallback
      if (data.address.state || data.address.province) {
        return data.address.state || data.address.province;
      }
    }
    
    // Fallback to a short version of display name
    return data.display_name?.split(',').slice(0, 2).join(',') || 'Your Location';
  } catch (error) {
    console.error('Error getting short location name:', error);
    return 'Your Location';
  }
}

// Reverse geocoding to get address from coordinates
export async function getAddressFromCoordinates(lat: number, lon: number): Promise<string> {
  try {
    // Using a free geocoding service (OpenStreetMap Nominatim)
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`
    );
    
    if (!response.ok) {
      throw new Error('Failed to fetch address');
    }
    
    const data = await response.json();
    
    if (data.address) {
      const parts = [];
      
      // Find the best community/neighborhood identifier
      const community = data.address.neighbourhood || 
                       data.address.suburb || 
                       data.address.hamlet || 
                       data.address.quarter || 
                       data.address.residential ||
                       data.address.village;
                       
      const city = data.address.city || 
                  data.address.town || 
                  data.address.municipality;
      
      // Add road/street information if available
      if (data.address.road) {
        parts.push(data.address.road);
      }
      
      // Add community information
      if (community) {
        parts.push(community);
      }
      
      // Add city information
      if (city && city !== community) {
        parts.push(city);
      } else if (data.address.county && !city) {
        parts.push(data.address.county);
      }
      
      // Add state for US addresses
      if (data.address.state) {
        parts.push(data.address.state);
      }
      
      return parts.length > 0 ? parts.join(', ') : data.display_name.split(',').slice(0, 3).join(',');
    }
    
    return data.display_name?.split(',').slice(0, 3).join(',') || 'Unknown location';
  } catch (error) {
    console.error('Error getting address:', error);
    return 'Unknown location';
  }
}

// Forward geocoding to get coordinates from address
export async function getCoordinatesFromAddress(address: string): Promise<{ lat: number; lon: number } | null> {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`
    );
    
    if (!response.ok) {
      throw new Error('Failed to fetch coordinates');
    }
    
    const data = await response.json();
    
    if (data && data.length > 0) {
      return {
        lat: parseFloat(data[0].lat),
        lon: parseFloat(data[0].lon)
      };
    }
    
    return null;
  } catch (error) {
    console.error('Error getting coordinates:', error);
    return null;
  }
}

// Check if coordinates are within a certain radius (in miles)
export function isWithinRadius(
  userLat: number,
  userLon: number,
  itemLat: number,
  itemLon: number,
  radiusMiles: number
): boolean {
  const distance = calculateDistance(userLat, userLon, itemLat, itemLon);
  return distance <= radiusMiles;
}

// Sort dishes by distance from user location
export function sortByDistance<T extends { latitude?: number | null; longitude?: number | null }>(
  items: T[],
  userLat: number,
  userLon: number
): (T & { distance?: number })[] {
  return items
    .map(item => ({
      ...item,
      distance: item.latitude && item.longitude 
        ? calculateDistance(userLat, userLon, item.latitude, item.longitude)
        : undefined
    }))
    .sort((a, b) => {
      if (a.distance === undefined && b.distance === undefined) return 0;
      if (a.distance === undefined) return 1;
      if (b.distance === undefined) return -1;
      return a.distance - b.distance;
    });
}