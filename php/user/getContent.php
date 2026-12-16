<?php
    require_once("../inc.php");
    $data = json_decode(file_get_contents("php://input"), true);

    $userid = $data['userid'];
    if(isset($data['token'])){
        $token = $data['token'];
    }
    
    $sql = "";

    if(!isset($token)){
        $sql = "SELECT storeid, name, fileKey, public, advertise, createdAt, mimetype, parent FROM file WHERE userid = ? AND public = true";
    }else{
        if( validity($userid, $token) != 1){
            echo json_encode( ["status" => Ret::UserTokenMissmatch->value] );
            exit();
        }
        $sql = "SELECT storeid, name, fileKey, public, advertise, createdAt, mimetype, parent FROM file WHERE userid = ?";    
    }
    $result = mysqli_execute_query($conn, $sql, [$userid]);
    $files = [];
    while( $row = mysqli_fetch_assoc($result) ) {
        $row['public'] = (bool)$row['public'];
        $row['advertise'] = (bool)$row['advertise'];
        // content of a file never changes after the upload, so the file on disk has the right date
        $path = __DIR__ . "/../../data/" . $userid . "/" . $row['storeid'] . "." . pathinfo($row['name'], PATHINFO_EXTENSION);
        $exists = is_file($path);
        $row['size'] = $exists ? filesize($path) : null;
        $row['modifiedAt'] = $exists ? filemtime($path) : null;
        $files[] = $row;
    }
    if(!isset($token)){
        $sql = "SELECT storeid, name, content, fileKey, public, advertise, createdAt, UNIX_TIMESTAMP(modifiedAt) AS modifiedAt, parent FROM note WHERE userid = ? AND public = true";
    }else{
        if( validity($userid, $token) != 1){
            echo json_encode( ["status" => Ret::UserTokenMissmatch->value] );
            exit();
        }
        $sql = "SELECT storeid, name, content, fileKey, public, advertise, createdAt, UNIX_TIMESTAMP(modifiedAt) AS modifiedAt, parent FROM note WHERE userid = ?";    
    }
    $result = mysqli_execute_query($conn, $sql, [$userid]);
    $notes = [];
    while( $row = mysqli_fetch_assoc($result) ) {
        $row['public'] = (bool)$row['public'];
        $row['advertise'] = (bool)$row['advertise'];
        $row['mimetype'] = "gn-note/v1";
        $row['size'] = strlen($row['content'] ?? "");
        $row['modifiedAt'] = (int)$row['modifiedAt'];
        $notes[] = $row;
    }
    if(!isset($token)){
        $sql = "SELECT storeid, name, fileKey, createdAt, UNIX_TIMESTAMP(createdAt) AS modifiedAt, public, advertise, parent FROM folder WHERE userid = ? AND public = true";
    }else{
        $sql = "SELECT storeid, name, fileKey, createdAt, UNIX_TIMESTAMP(createdAt) AS modifiedAt, public, advertise, parent FROM folder WHERE userid = ?";
    }
    $result = mysqli_execute_query($conn, $sql, [$userid]);
    $folders = [];
    while( $row = mysqli_fetch_assoc($result) ) {
        $row['public'] = (bool)$row['public'];
        $row['advertise'] = (bool)$row['advertise'];
        $row['modifiedAt'] = (int)$row['modifiedAt'];
        $folders[] = $row;
    }


    echo json_encode( ["status" => Ret::Ok->value, "files" => $files, "notes" => $notes, "folders" => $folders] );
