" SE11 table definition reference for ZDEPARTMENT.
@EndUserText.label : 'Employee Department'
@AbapCatalog.enhancement.category : #NOT_EXTENSIBLE
define table zdepartment {
  key mandt          : abap.clnt not null;
  key department_id  : abap.char(12) not null;
  department_name    : abap.char(80);
  manager_name       : abap.char(80);
  description        : abap.char(255);
  created_at         : abap.utclong;
  changed_at         : abap.utclong;
}
