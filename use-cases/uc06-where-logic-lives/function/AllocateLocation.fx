ForAll(
    Filter('Work tasks' As T, T.Location.Name = LocationName) As T,
    With(
        { R: LookUp(Resources As X, X.Skill = T.'Required skill') },
        If(
            !IsBlank(R),
            Collect(Assignments, { Name: T.Name & " to " & R.Name, Resource: R, 'Work task': T, Hours: T.Hours, Run: RunTag })
        )
    )
);
{ Assigned: CountRows(Filter(Assignments As A, A.Run = RunTag)) }
