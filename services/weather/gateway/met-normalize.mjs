export function parseMET(j){
 const updated=Date.parse(j.properties?.meta?.updated_at),rows=(j.properties?.timeseries||[]).map(x=>{
  const d=x.data?.instant?.details||{},period=[1,6,12].find(h=>x.data?.[`next_${h}_hours`]?.summary?.symbol_code),step=period?x.data[`next_${period}_hours`]:null,amount=step?.details?.precipitation_amount;
  return {time:Date.parse(x.time),temp:d.air_temperature,wind:d.wind_speed,windDirection:d.wind_from_direction,cloud:d.cloud_area_fraction,cloudLow:d.cloud_area_fraction_low,cloudMedium:d.cloud_area_fraction_medium,cloudHigh:d.cloud_area_fraction_high,fog:d.fog_area_fraction,humidity:d.relative_humidity,dewPoint:d.dew_point_temperature,precip:Number.isFinite(amount)&&period?amount/period:undefined,precipAmount:Number.isFinite(amount)?amount:undefined,periodHours:period,symbol:step?.summary?.symbol_code||""};
 }).filter(x=>Number.isFinite(x.time)&&Number.isFinite(x.temp));
 if(!Number.isFinite(updated)||!rows.length)throw Error("Incomplete forecast");
 return {schemaVersion:2,updated,rows};
}
