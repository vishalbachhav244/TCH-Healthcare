import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { expect, it } from 'vitest';
import { examplePatientId, patientFacility } from './accounts';
import { db } from './database';

it('adds measurement history to an existing browser profile without replacing its records', async () => {
  const referenceDay = '2026-11-04';
  const tenantId = 'meridian';
  const oldProfile = new Dexie(db.name);
  oldProfile
    .version(39)
    .stores(
      Object.fromEntries(
        db.tables
          .filter(({ name }) => name !== 'healthMeasurements')
          .map(({ name, schema }) => [
            name,
            [schema.primKey.src, ...schema.indexes.map(({ src }) => src)].join(','),
          ]),
      ),
    );
  await oldProfile.open();
  await oldProfile.table('metadata').add({ key: 'referenceDay', value: referenceDay });
  await oldProfile
    .table('patients')
    .add({ id: examplePatientId, tenantId, name: 'Existing profile' });
  await oldProfile.table('facilities').add({ id: patientFacility, tenantId });
  oldProfile.close();

  await db.open();
  expect((await db.patients.get(examplePatientId))?.name).toBe('Existing profile');
  const readings = await db.healthMeasurements.toArray();
  expect(readings).toHaveLength(87);
  expect(readings.find(({ id }) => id === 'demo-measurement-glucose-0')).toMatchObject({
    patientId: examplePatientId,
    facilityId: patientFacility,
    day: referenceDay,
    value: 111,
  });
  db.close();
  await db.open();
  expect(await db.healthMeasurements.count()).toBe(87);
});
