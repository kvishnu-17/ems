REPORT zemployee_overview.

PARAMETERS p_dept TYPE zemployee-department_id.

START-OF-SELECTION.
  DATA(lo_service) = NEW zcl_employee_service( ).

  TRY.
      DATA(lt_employees) = lo_service->list_employees( iv_department_id = p_dept ).
      IF lt_employees IS INITIAL.
        MESSAGE 'No employees found for the selected department.' TYPE 'S'.
        RETURN.
      ENDIF.
      cl_salv_table=>factory(
        IMPORTING r_salv_table = DATA(lo_alv)
        CHANGING  t_table      = lt_employees ).
      lo_alv->get_functions( )->set_all( abap_true ).
      lo_alv->display( ).
    CATCH cx_salv_msg INTO DATA(lx_alv).
      MESSAGE lx_alv->get_text( ) TYPE 'E'.
    CATCH zcx_employee_error INTO DATA(lx_employee).
      MESSAGE lx_employee->get_text( ) TYPE 'E'.
  ENDTRY.
